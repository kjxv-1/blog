---
title: Cloudflare CDN 中转图文教程｜3X-UI 配置 WebSocket＋TLS
description: 结合原文 15 张真实操作截图，说明 Cloudflare 域名接入、DNS 小黄云与严格加密模式，再补充 3X-UI 证书、入站及客户端配置。
tutorial: true
slug: cloudflare-cdn
cover: images/fm.png
date: 2026-11-23
updated: 2026-11-23
tags: [网络搭建, Cloudflare]
pin: false
draft: false
---

# ☁️ Cloudflare CDN 中转图文教程

VPS 原来的 IP 直连不稳定，或者部分网络访问不了时，可以尝试让客户端先连接 Cloudflare，再由 Cloudflare 转发到 VPS。本文以 **3X-UI 的 VLESS＋WebSocket＋TLS** 为例，说明域名、证书、入站和客户端应该怎样配合。

**先记住：这是增加一条连接路径，速度和可用性需要实际测试。** 它不会修复 VPS 本身，也不保证接入后一定更快。只有“本地能连接 Cloudflare、Cloudflare 也能连接 VPS”这两段都正常，才有机会改善原来的连接问题。

> **配图说明：** Cloudflare 操作过程引用 ifeng／HiFeng's Blog [原文](https://www.hicairo.com/post/24)的 **15 张真实截图**，保留原有水印和标注，图下注明原图编号。这些是 **2022 年的界面**，请结合每步的当前设置说明操作；原文未展示的证书与 3X-UI 参数部分，使用本站补充的说明及示意图。原图许可见[文末来源说明](#cf-references)。

[查看适用范围](#cf-scope) · [开始配置](#cf-domain) · [客户端对照](#cf-client) · [连接排查](#cf-errors)

## 🧭 先看是否适用 { #cf-scope }

### 哪些节点可以这样接入

Cloudflare 普通“小黄云”代理面向 HTTP／HTTPS，支持 WebSocket。本文使用的连接组合是 **VLESS＋WebSocket（WS）＋TLS**，不能把其他节点的地址改成域名后就直接套用。[Cloudflare WebSocket 说明](https://developers.cloudflare.com/network/websockets/)和[代理端口说明](https://developers.cloudflare.com/fundamentals/reference/network-ports/)列出了相关能力与限制。

| 当前节点或需求 | 本文方案是否适用 |
| :--- | :--- |
| VLESS／VMess＋WS＋TLS | 属于可通过普通 CDN 代理的组合；本文具体演示 VLESS |
| VLESS＋TCP／RAW＋REALITY | 不能照搬；应另外创建本文的 WS＋TLS 入站 |
| Hysteria2、TUIC、WireGuard、普通 SSH | 不能直接通过普通小黄云中转这些原生协议 |
| VPS 已关机、欠费，或 Cloudflare 到源站也不通 | 先处理源站问题，开启代理不能解决 |
| 希望目标网站看到住宅 IP | CDN 只改变入口路径；本例访问外网时仍从 VPS 出口出去 |

!!! note "关于传输方式的选择"
    本文选择 WS 是为了讲清楚兼容常见客户端的 CDN 接入流程。Xray 官方目前建议新部署评估 XHTTP，以减少 WebSocket 的明显流量特征；本文不把 WS 作为所有环境的性能或隐蔽性首选。参见 [Xray WebSocket 文档](https://xtls.github.io/config/transports/websocket.html)。

### 先看懂整条连接路径

![连接路径示意：客户端通过 TLS 连接 Cloudflare，Cloudflare 再通过 TLS 连接 VPS 上的 3X-UI 入站；访问外网时使用 VPS 出口](images/01-network.svg)

<small>本站补充示意图：用于说明连接路径。</small>

这里有**两段独立的 TLS 连接**：客户端验证 Cloudflare 的边缘证书，Cloudflare 验证 VPS 上的源站证书。Cloudflare 会终止外层 TLS，因此需要把它视为受信任的中间服务；这不等于目标网站自身的 HTTPS 加密也自动被解开。

“小黄云隐藏源站 IP”指正常 DNS 查询返回 Cloudflare 的入口地址，**不代表源站从此绝对不会暴露**；历史解析、其他直连记录及源站服务仍可能泄露地址。[代理状态说明](https://developers.cloudflare.com/dns/proxy-status/)

## 🧰 操作前准备好 { #cf-ready }

| 需要准备 | 具体要求 |
| :--- | :--- |
| 自己的域名 | 能修改域名的 DNS／Nameserver 设置 |
| Cloudflare 账号 | 可管理该域名；本文用普通代理功能，不需要 Workers 或 Tunnel |
| 一台 VPS | 能通过 SSH、厂商控制台等方式管理，且 Cloudflare 能访问其入站端口 |
| 已安装的 3X-UI | 能正常打开管理面板；未安装可先看[本站 3X-UI 视频文档](../../../blog/posts/2026-10-16-3x-ui/index.md) |
| 客户端 | 本文以 v2rayN 为例，其他客户端按相同参数配置 |
| 可用的 TCP 端口 | 本例用 `443`；确认没有与现有网站、面板或节点冲突 |

建议**新增一条入站**，调通后再决定是否长期使用。保留原来的可用节点，方便比较效果和切换。

**本文统一使用以下示例：**

| 项目 | 示例值 |
| :--- | :--- |
| 主域名 | `example.com` |
| 节点域名 | `proxy.example.com` |
| VPS 公网 IPv4 | `203.0.113.10` |
| 节点端口 | `443` |
| WS 路径 | `/cf-ws-a7f3` |
| 用户 UUID | 由你自己的 3X-UI 生成 |

**域名、IP 和路径都只是示例。** `203.0.113.10` 是文档示例地址，不能用于实际连接。把域名和 IP 换成自己的；路径也建议自行设置，并确保两端完全一致。

## 🌐 第一步接入域名 { #cf-domain }

### 已经使用 Cloudflare 的域名

如果域名已经在你的 Cloudflare 账号中，且状态为 **Active／已激活**，直接进入下一步添加节点解析，不必重新修改 Nameserver。

### 登录账号并添加域名

打开 [Cloudflare 控制台](https://dash.cloudflare.com/)，使用自己的账号登录。没有账号时，从注册入口完成注册，再进入控制台。

![原文图01：Cloudflare 登录页面，包含邮箱、密码、登录和注册入口](images/source-01.webp)

<small>原文图01 · 登录页面（2022 年界面）。</small>

原文从左侧 **“网站”→“添加站点”** 开始。当前界面若显示 **Domains／域名**或 **Onboard a domain／接入域名**，进入的是同一类域名接入流程。

![原文图02：左侧选择网站，点击添加站点按钮](images/source-02.webp)

<small>原文图02 · “网站／添加站点”入口，红框和箭头为原作者标注。</small>

填写**自己拥有的主域名**，例如本文用作占位的 `example.com`，然后继续。此处先接入主域名，节点子域名 `proxy.example.com` 在第二步的 DNS 记录中建立。

![原文图03：添加站点页面的主域名输入框与添加按钮](images/source-03.webp)

<small>原文图03 · 主域名填写位置。图中 baidu.com 是原文的演示内容，请换成自己的域名。</small>

### 选择套餐并核对解析

按自己的需要选择套餐。仅复现本文的普通 WebSocket 代理流程时，可以选择 **Free／免费方案**；不需要为了跟着本教程操作而购买图中的付费套餐。

![原文图04：套餐选择页面底部的Free免费方案及继续按钮](images/source-04.webp)

<small>原文图04 · Free 方案位置；图中的付费价格为历史界面信息。</small>

接下来检查 Cloudflare 扫描、导入的 DNS 记录。原文截图演示从空列表继续；**如果你的域名已有网站或邮箱，要先补齐现有记录，再继续**，尤其核对 A、AAAA、CNAME、MX 和 TXT。节点专用记录也可以在完成接入后按第二步添加。

![原文图05：接入向导的DNS记录检查页面、橙色和灰色代理状态说明及继续按钮](images/source-05.webp)

<small>原文图05 · DNS 记录检查页；空列表是原文示例，不表示需要删除已有解析。</small>

### 更换域名名称服务器

Cloudflare 会分配一组 Nameserver／名称服务器。复制**自己页面显示的值**，到域名注册商的名称服务器设置中更换，保存后回到 Cloudflare 检查激活状态。

![原文图06：Cloudflare名称服务器分配结果及完成检查按钮](images/source-06.webp)

<small>原文图06 · 复制当前域名分配的 Nameserver；不要照抄截图中的服务器名称。</small>

如果原注册商处已经启用 DNSSEC，应按迁移流程先关闭旧的 DNSSEC／移除旧 DS 记录，再切换 Nameserver；接入成功后可重新启用 Cloudflare DNSSEC。带着旧 DS 记录直接更换，可能造成解析失败。具体顺序见[官方域名接入指南](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/)。

域名显示 **Active／已激活**后，再继续后面的配置。若域名原本就由 Cloudflare Registrar 注册并使用 Cloudflare 名称服务器，通常无需另到注册商更换。

### 对照旧版快速入门向导

原文接下来展示了五张快速入门截图。它们完整保留在下方，方便对照旧教程；**当前界面没有这个向导时，可以直接进入第二步，不必寻找已经取消的选项。**

| 原文截图中的项目 | 本文应怎样处理 |
| :--- | :--- |
| 图07：自动 HTTPS 重写 | 用于网页资源的 HTTP 链接重写，不是 WS 节点接通的必需设置 |
| 图08：始终使用 HTTPS | 用于把 HTTP 请求重定向到 HTTPS；本文客户端直接使用 TLS，不靠重定向建立 WS |
| 图09：Auto Minify | 已弃用，跳过；不用再勾选图中的 JS／CSS／HTML |
| 图10：Brotli 独立开关 | 旧开关已弃用，跳过；不需要为了中转节点重现这个界面 |
| 图11：向导摘要／完成 | 仅表示结束旧向导，不代表节点、证书或源站已配置完成 |

[自动 HTTPS 重写](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/automatic-https-rewrites/)与[始终使用 HTTPS](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/always-use-https/)的作用见官方说明；Auto Minify 和 Brotli 旧设置的变更见[官方弃用记录](https://developers.cloudflare.com/fundamentals/api/reference/deprecations/)。

??? note "展开原文图07—11：旧版快速入门界面"
    **原文图07：自动 HTTPS 重写。** 图中开启的是网页链接重写功能，不替代入站的 TLS 设置。

    ![原文图07：旧版快速入门向导中的自动HTTPS重写开关](images/source-07.webp)

    **原文图08：始终使用 HTTPS。** 开启前应确认该域名下已有业务支持 HTTPS；无需为了本文节点改变其他站点的设置。

    ![原文图08：旧版快速入门向导中的始终使用HTTPS开关](images/source-08.webp)

    **原文图09：Auto Minify，当前跳过。** 原文勾选了 JavaScript、CSS 和 HTML；此旧功能现已弃用。

    ![原文图09：旧版Auto Minify的JavaScript、CSS和HTML勾选项，当前已弃用](images/source-09.webp)

    **原文图10：Brotli 旧开关，当前跳过。** 这张图用于历史界面对照。

    ![原文图10：旧版Brotli压缩开关，当前独立设置已弃用](images/source-10.webp)

    **原文图11：完成旧版向导。** 之后仍需添加节点解析、配置源站证书和入站，并检查加密模式。

    ![原文图11：旧版快速入门向导摘要及完成按钮](images/source-11.webp)

## 🟠 第二步添加解析 { #cf-dns }

进入该域名的 **DNS → Records／记录**，找到 **添加记录／Add record**。原文截图用红框标出了 DNS 菜单和按钮：

![原文图13：在Cloudflare中选择DNS菜单，点击添加记录](images/source-13.webp)

<small>原文图13 · DNS 菜单与“添加记录”入口。</small>

添加一条专门用于节点的解析，填写值按下表替换为自己的信息：

| 字段 | 本例填写 | 注意事项 |
| :--- | :--- | :--- |
| 类型／Type | `A` | VPS 使用 IPv4 时选 A |
| 名称／Name | `proxy` | 在 example.com 下生成 proxy.example.com |
| IPv4 地址／Content | 你自己的 VPS 公网 IPv4 | 本例 `203.0.113.10` 仅作演示 |
| 代理状态／Proxy status | **Proxied／已代理，橙色小云朵** | 灰色 DNS only 只是解析，不会中转 |
| TTL | Auto／自动 | 保持默认 |

下面是原文添加 A 记录的真实操作界面。选择类型、填写名称和源站 IP，保持橙色代理状态，然后保存：

![原文图14：新增A记录时填写名称和IPv4地址、开启橙色代理并点击保存](images/source-14.webp)

<small>原文图14 · 原图使用名称 example、IP 199.59.148.8；这些不是本文要求填写的值。本文的名称示例是 proxy，IP 必须换成你自己的 VPS 公网 IP。</small>

保存后，在记录列表中核对这条记录的类型、名称和内容，并确认显示**橙色云朵／已代理**：

![原文图15：保存后的A记录列表中显示橙色云朵与已代理状态](images/source-15.webp)

<small>原文图15 · 保存后的代理状态。应检查你刚创建的那条节点记录。</small>

如果只使用 IPv6 回源，则改为 **AAAA 记录＋VPS 公网 IPv6**，并确认入站监听 IPv6、IPv6 防火墙放行且 Cloudflare 能回源。先用一个已确认可达的源站地址调通，再考虑增加另一种地址。

**不要填写 3X-UI 管理面板的网址，也不要把端口写进 DNS 地址栏。** DNS 记录填的是源站 IP；节点端口稍后在入站和客户端里配置。

通过[代理状态说明](https://developers.cloudflare.com/dns/proxy-status/)可以确认：橙色记录正常生效后，公开解析返回的是 Cloudflare 地址。仅仅把域名托管到 Cloudflare，或者使用其公共 DNS，并不等于已经启用代理。

## 🔐 第三步准备证书 { #cf-cert }

### 分清边缘证书和源站证书

![两段 TLS 与证书示意：客户端信任 Cloudflare 边缘证书，Cloudflare 在 Full strict 下验证 VPS 的源站证书，Origin CA 证书不直接发给客户端](images/03-tls.svg)

<small>本站补充示意图：原文没有展示证书创建和安装过程，此图用于分清两段连接的证书。</small>

- **边缘证书**：客户端连接 Cloudflare 时使用。在 Cloudflare 的 **SSL/TLS → Edge Certificates／边缘证书** 中，确认覆盖 `proxy.example.com` 的证书状态已生效。见[边缘证书启用说明](https://developers.cloudflare.com/ssl/edge-certificates/universal-ssl/enable-universal-ssl/)。
- **源站证书**：安装到 VPS 的节点入站上，用于 Cloudflare 连接 VPS。可以使用有效的公共 CA 证书，也可以使用 Cloudflare Origin CA 证书。

本例使用一级子域名 `proxy.example.com`。不要随意换成更深层的域名，再假定当前边缘证书也一定覆盖。

### 方式一：沿用已有的有效证书

如果 VPS 已有覆盖节点域名、尚未过期的公共 CA 证书，直接在下一步入站中使用对应证书和私钥即可。使用 ACME 证书时，应保留自动续期；续期后也要让入站加载新证书。

需要新申请公共证书的用户，可参考 [3X-UI 官方证书配置说明](https://github.com/MHSanaei/3x-ui/wiki/Configuration)。DNS 验证方式可以在开启代理时使用，不必为了申请证书长期关闭小黄云。

### 方式二：创建 Cloudflare 源站证书

没有现成证书、并且这个节点准备一直通过 Cloudflare 接入时，可按以下方法创建：

1. 进入 **SSL/TLS → Origin Server／源站服务器**。
2. 在 **Origin Certificates／源站证书** 中选择 **Create Certificate／创建证书**。
3. 选择由 Cloudflare 生成私钥和 CSR，使用 RSA 或 ECC。
4. 在域名列表中确认包含你自己的节点域名，例如 `proxy.example.com`。
5. 选择有效期并创建，格式使用 **PEM**。
6. 分别保存 **Origin Certificate／源站证书**和 **Private Key／私钥**的完整内容，供下一步使用。离开生成页面后，私钥不能再次查看。

私钥只放在自己的服务器或安全保存位置，不放进公开文章、截图、GitHub 仓库或分享链接中。创建步骤和适用范围见 [Cloudflare Origin CA 官方说明](https://developers.cloudflare.com/ssl/origin-configuration/origin-ca/)。

!!! warning "Origin CA 证书的使用位置"
    它用于 **Cloudflare → VPS**，不是给普通客户端直接信任的证书。关闭小黄云后直接连接源站，可能出现“不受信任”的证书错误。不要通过开启“跳过证书验证”来掩盖这个问题；如果需要直连，应改用客户端信任的有效证书。

## 🖥️ 第四步配置入站 { #cf-inbound }

### 基础与传输配置

打开 3X-UI 的 **入站列表 → 添加入站**。本文让这个入站自己处理 TLS，不额外套一层 Nginx。

| 配置位置 | 字段 | 本例设置 |
| :--- | :--- | :--- |
| 基础配置 | 备注 | Cloudflare-WS，或自己容易识别的名称 |
| 基础配置 | 协议 | **VLESS** |
| 协议配置 | Decryption／解密（如提供） | **none**，与本文客户端配置对应 |
| 基础配置 | 监听地址 | IPv4 本例可用 `0.0.0.0`；不要填节点域名或 Cloudflare IP |
| 基础配置 | 端口 | **443** |
| 用户／客户端 | UUID | 在自己的面板中生成 |
| 用户／客户端 | Flow／流控 | **留空**，不要沿用 REALITY 节点的 Vision 值 |
| 传输 | 网络／传输方式 | **WebSocket／ws** |
| 传输 | Path／路径 | `/cf-ws-a7f3` |
| 传输 | Host（如果界面提供） | `proxy.example.com` |
| 传输 | Proxy Protocol | **关闭**；本例没有向入站发送 PROXY 协议的前置服务 |
| 安全 | 安全方式 | **TLS**，不是 REALITY |
| 安全 | Server Name／SNI（如提供） | `proxy.example.com` |
| 安全 | ALPN（如需填写） | `http/1.1`，与本文 WS 握手对应 |

路径以 `/` 开头，区分大小写。第一次配置先使用普通路径，不额外加 Early Data、路径重写或其他参数，便于排查。WS 的 Host、路径与 PROXY 协议含义可参见 [Xray 官方说明](https://xtls.github.io/config/transports/websocket.html)。

### 在入站中填写证书

在这个入站的 **安全 → TLS → 证书**区域，按自己的情况选择：

- **证书内容方式**：将上一节保存的完整 PEM 证书粘贴到证书栏，完整私钥粘贴到私钥栏，保留开头和结尾的标记行。
- **证书路径方式**：填写这台 VPS 上实际存在的证书文件与私钥文件绝对路径，并确保运行 Xray 的进程有权读取。Docker 安装还需要使用容器内能访问到的路径。

部分版本把证书栏标为“公钥”，这里填写的是 **PEM 证书内容或证书文件路径**；不是 REALITY 公钥，也不是仅粘贴证书中的一小段字符。

**这里设置的是节点入站的 TLS，不是管理面板的 HTTPS 证书。** 不要把 Origin CA 证书随意替换到平时直接访问的面板上。

### 设置分享地址并保存

如果界面提供 **分享地址策略**，选择 **自定义**，分享地址填写 `proxy.example.com`，避免导出的链接仍带源站 IP。不同版本的导出功能可能不同，最终仍以客户端中的实际参数为准。

保存后确认入站已启用，检查 Xray 运行状态和日志，并在**厂商安全组、VPS 系统防火墙**中放行 **TCP 443**。只放行 UDP 443 不能满足本文的 WS 入站。

VPS 终端可用下面这条只读命令检查监听情况：

```bash
ss -lntp '( sport = :443 )'
```

需要看到这个端口由预期的入站进程监听。没有监听先查入站日志；如果已经被网站、面板或其他节点使用，先处理端口冲突，不能让两个独立服务同时直接占用同一监听地址和端口。

??? tip "443 已有服务，能否使用 8443？"
    Cloudflare 也支持 HTTPS 端口 `8443`。可将**入站端口、客户端端口、安全组和系统防火墙**一起改为 TCP 8443，证书、域名和 WS 路径保持对应。本文不设置端口重写，因此两端端口需要一致。不要保留客户端 443、只把源站改成 8443。还应检查现有 Cloudflare 规则是否限制非标准端口。见[官方端口列表](https://developers.cloudflare.com/fundamentals/reference/network-ports/)。

## 🛡️ 第五步核对代理 { #cf-proxy }

源站入站和证书准备完成后，再核对 Cloudflare：

1. **DNS → Records**：节点记录仍为 **Proxied／已代理**。
2. **SSL/TLS → Overview／概述**：本节点使用 **Full (strict)／完全（严格）**。
3. **Network／网络 → WebSockets**：确认已开启；菜单位置以当前控制台为准。
4. **SSL/TLS → Edge Certificates**：确认节点域名对应的边缘证书已生效。

原文在 **SSL/TLS → 概述**中选择了 **完全（严格）**，对应下图红框中的选项。请在自己的源站证书和 TLS 入站准备好后，再核对这个模式：

![原文图12：Cloudflare的SSL TLS概述页面选择完全严格加密模式](images/source-12.webp)

<small>原文图12 · 加密模式选择“完全（严格）”；源站需使用匹配域名的有效证书。</small>

Full (strict) 会验证源站证书的有效期、域名匹配及签发机构。选 **Flexible** 会让 HTTPS 请求以明文 HTTP 回源，与本例的 TLS 入站不匹配；普通 Full 也不能替代严格的源站证书验证。[Full (strict) 官方说明](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/)

**同一主域名下已有网站时，先核对修改范围。** 全局 SSL/TLS 模式可能影响其他启用代理的域名；可通过 **Rules → Configuration Rules／配置规则**，以 `Hostname equals proxy.example.com` 为条件，仅为节点域名设置 SSL 为 Strict／Full (strict)。参见[官方加密模式说明](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/)。

不需要为这个节点照抄网页优化教程中的所有开关。旧教程里的 Auto Minify 及独立 Brotli 设置已被弃用，它们也不是 WS 中转的必要条件；不要为了找不到旧按钮而卡在这里。[功能弃用记录](https://developers.cloudflare.com/fundamentals/api/reference/deprecations/)

## 📲 第六步配置客户端 { #cf-client }

从 3X-UI 导出这个入站的分享链接或二维码，导入 v2rayN，再编辑节点逐项核对。**不要只更换旧 REALITY 节点的地址。**

![客户端与服务端参数对照：VLESS、WS、TLS、443、相同 UUID 和 WS 路径；地址、Host、SNI 均对应自己的节点域名](images/04-settings.svg)

<small>本站补充示意图：原文未提供 3X-UI／v2rayN 配置截图，这里使用参数对照，并非后台实拍。</small>

| v2rayN 中的项目 | 应填写的内容 |
| :--- | :--- |
| 协议 | VLESS |
| 地址／Address | **proxy.example.com**，替换为自己的节点域名 |
| 端口／Port | 443 |
| 用户 ID／UUID | 与刚才创建的入站用户一致 |
| 加密／Encryption | none，按 VLESS 节点要求 |
| Flow／流控 | 留空 |
| 传输协议／Network | ws／WebSocket |
| 伪装域名／Host | proxy.example.com |
| 路径／Path | /cf-ws-a7f3，与服务端完全一致 |
| 传输层安全 | tls |
| SNI／Server Name | proxy.example.com |
| ALPN（如填写） | http/1.1 |
| 跳过证书验证／allowInsecure | **关闭／false** |

**地址、Host、SNI 在本例中都用自己的同一个域名。** Host 和 SNI 栏不带 `https://`、端口或路径。VLESS 的 `encryption=none` 是协议字段，不代表本文两段 TLS 没有加密。

保存后选中这个节点，按客户端的常规方法启用代理，再访问需要测试的网站。首次配置先不使用优选 IP、域名前置或第三方中转域名，减少需要同时排查的变量。

## ✅ 第七步检查效果 { #cf-check }

### 检查解析是否生效

在自己的电脑上运行：

```text
nslookup proxy.example.com
```

换成自己的域名，观察结果。正常代理生效时，应解析到 Cloudflare 的入口地址，而不是直接返回填入的源站 IP。出现缓存时可换解析器或清理本机缓存后再查。

**解析正确只说明入口解析正常，不等于节点已调通。** 还要继续验证 TLS、WS 和实际访问。

### 检查连接及实际用途

| 检查项 | 怎么判断 |
| :--- | :--- |
| 客户端能否建立连接 | 查看连接日志，确认没有 TLS、WS 或认证报错 |
| 网站能否正常打开 | 用该节点实际访问；只有延迟数字并不足以证明可用 |
| 长连接是否稳定 | 连续使用一段时间，观察是否反复断开或重连 |
| 速度是否改善 | 同设备、同网络、相近时段比较，测试时选流量消耗可控的任务 |
| 出口是否符合预期 | 本例正常应从 VPS 出口访问外网，不会自动变成 Cloudflare 或住宅出口 |

直接用浏览器打开 `https://proxy.example.com/`，可能看到 400／404，因为本例的 Xray 入站不是普通网站，且 WS 使用特定路径和升级请求。**浏览器没显示网页，不足以断定节点失败；浏览器能打开某个页面，也不足以证明节点认证成功。**

Cloudflare 更新边缘服务或连接长时间空闲，都可能使 WS 断开；客户端应能自动重连，支持心跳的版本可按需设置。不要把“连过一次”当作永久稳定的证明。[WebSocket 连接说明](https://developers.cloudflare.com/network/websockets/)

## 🔎 连接失败怎么查 { #cf-errors }

按 **域名解析 → 入站监听／防火墙 → TLS → WS 参数 → 用户认证** 的顺序检查。一次修改一项，再看日志中的变化。

| 现象 | 优先检查 |
| :--- | :--- |
| 域名无法解析、NXDOMAIN／SERVFAIL | 域名是否激活、记录是否存在，Nameserver 和 DNSSEC 是否正确 |
| [521：源站拒绝连接](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-521/) | 入站是否启动、端口是否正确，防火墙是否拒绝 Cloudflare 回源 |
| [522：连接源站超时](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-522/) | DNS 中的源站 IP、路由、安全组及防火墙；本地访问不到与 Cloudflare 回源不到是两件事 |
| [525：源站 TLS 握手失败](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-525/) | 源站端口是否真的启用 TLS、证书及私钥是否匹配并加载、TLS／ALPN 配置是否兼容 |
| [526：源站证书无效](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-526/) | 源站证书是否过期、覆盖节点域名，是否为受支持的公共 CA 或 Origin CA 证书 |
| 客户端提示证书不匹配、不受信任 | 地址和 SNI 是否正确、边缘证书是否生效；是否误关小黄云后直连了 Origin CA 源站 |
| WS 握手失败、400／404、bad handshake | 两端是否都选 WS，Host、路径、端口是否一致，是否存在重定向或路径改写规则 |
| 返回 403 或人机验证页面 | 查看 Cloudflare 安全事件及该主机名命中的规则；客户端无法完成交互式挑战，不要直接关闭整个站点的安全防护 |
| WS 已建立但无法正常访问 | UUID、Flow、用户流量／到期限制，以及 Xray 路由和出站配置 |
| 偶发断开、连接后无流量 | 查看客户端与源站日志，核对超时、心跳及线路质量，不要只测 Ping |

### 仍不通时保留哪些信息

保留**发生时间、错误代码、客户端报错摘要、入站状态和 Cloudflare Ray ID（若有）**，便于定位同一次请求。向别人求助时不要公开私钥、UUID、完整订阅或管理面板密码。

已经确认连接正常后，可再考虑按 [Cloudflare 官方 IP 范围](https://www.cloudflare.com/ips/)限制源站入站的访问来源；这是后续防护，不是首次配置的必做步骤。更改防火墙时保留 SSH／控制台管理入口，不能把自己锁在服务器外。

## 📚 参考与延伸阅读 { #cf-references }

**原文操作截图（图01—15）：** ifeng／HiFeng's Blog，[《V2ray 使用 Cloudflare 中转流量，拯救被墙的 IP》](https://www.hicairo.com/post/24)，发布于 **2022 年 10 月 7 日**。原文声明使用 [CC BY-NC-SA 4.0 许可](https://creativecommons.org/licenses/by-nc-sa/4.0/)。引用的原图保留原水印、箭头和红框，未裁剪或修改；原图的使用与再传播遵循其原许可。

**本站补充内容：** 重新编排的操作讲解、当前设置说明、证书与 3X-UI／v2rayN 参数对照、排查表，以及正文中单独注明的三张示意图和独立封面。真实截图与补充示意图分别标注，便于按图操作和核对版本差异。

主要技术资料已在各步骤就近链接，包括 Cloudflare 的 DNS 接入、代理状态、证书与 WebSocket 文档，以及 Xray／3X-UI 的配置说明。资料核对日期：**2026 年 11 月 23 日**。不同地区与线路的效果可能不同，配置后请按本文清单验证实际连通性。

- [3X-UI 安装与基础配置视频文档](../../../blog/posts/2026-10-16-3x-ui/index.md)
- [VPS 无法连接时的其他应急方案](../../../blog/posts/2026-11-01-IP%20Ban%20Fix/index.md)
- [VPS 配置与平台推荐](../../../recommend/1-vps/index.md)

