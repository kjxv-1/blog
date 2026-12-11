# VPS 监控运维

博客页面 `/vps/` 从 `https://vps-api.kjxv.net/api/status` 读取数据。
VPS 每 60 秒主动上报；连续 180 秒未收到上报标为“上报中断”，不直接推断 VPS 已关机。
程序不开放入站端口，不读取或修改代理配置。
状态 API 仅在 Worker 内部缓存 20 秒，对浏览器返回 `Cache-Control: no-store`；前端读取也禁用浏览器 HTTP 缓存，避免域名的 4 小时浏览器缓存设置让旧上报时间被误判为中断。

## 已部署的试点

- JTTI 香港，200 Mbps；搬瓦工美国，2.5 Gbps。
- Panstar 德国、新加坡各 1 Gbps，美国 500 Mbps，2026-12-08 接入；自动检测均为 Debian 12 x86_64。
- 上述五台机器各设置每月 200 GB 测速额度。
- 2026-12-10 接入 Panstar 香港 100 Mbps（Debian 12 x86_64，512 GB/月）、Vmiss 香港 100 Mbps（Ubuntu 24.04.3 LTS x86_64，300 GB/月）、RackNerd 美国 1 Gbps（Ubuntu 24.04 LTS x86_64，3000 GB/月）。共八台；吞吐测速仍未启用。
- 全部卡片按“精品线路、优化线路、普通线路”分组分排，顶部筛选同步分类。分类依据配置的套餐描述，运营商旁的具体回程标签依据独立路由测试，两者不能混用。
- Panstar 香港套餐按提供信息归入精品线路，但本次回程实测为电信 163、联通 4837、移动 CMI，未观测到 CN2、9929 或 CMIN2；保留这一差异供复核。
- 卡片仅展示核验过的具体回程骨干名称；未确认的线路不填泛化标签。
- Cloudflare Worker `kjxv-vps-monitor`，D1 数据库同名。
- 上报凭据在 VPS `/etc/kjxv-monitor/config.json`，权限 `root:kjxv-monitor 0640`。
  密码、节点链接和上报 token 不应进入此仓库。

## 测速状态与方法

当前 **尚未启用上传下载测速**，因为还没有确认允许定时测速并公开结果的国内三网目标。
`benchmark.py` 是独立实现的 HTTPS 单连接测试器，未使用有非商业限制的第三方测速 CLI。
它不自动发现或切换目标，避免不同日期换节点却直接比较。
这仍然是 VPS 与国内测量服务器之间的参考值，不能当作家庭宽带或 VLESS 实际速度。

下载请求：HTTPS GET，可发送 Range，禁用压缩，达到传输量或时间上限后关闭。
上传请求：HTTPS chunked POST，接收端必须完整接收并返回 2xx；未经接收端确认的上传不记为有效速度。
测量固定使用 IPv4，拒绝私网地址、HTTP、重定向和无效 TLS 证书。
测速字段的收发方向在 API 中统一转换为国内用户视角：VPS TX = 下载，VPS RX = 上传。

启用后的默认计划：每周日北京时间 14:10 和 21:10，各随机延迟 0–15 分钟；白天与晚高峰各一轮。
每家运营商每轮连续测试 3 次，每次每方向最多 100 MB / 12 秒；每个方向都必须有 3 个有效样本才发布中位数。
任一方向不足 3 个有效样本，本轮标为未完成，不能将一两次结果冒充三次中位数；3 次有效但有单次低于 3 秒时标为短时样本。
结果包含连接耗时，有限样本不适合证明 2.5 Gbps 的峰值能力。
每个方向开始前先预留 125 MB，失败、重启均不退回。
三网、两时段、三次、双方向按一个月最多 5 个周日计算，最大应用载荷 18 GB，保守预留 22.5 GB；额外手动测试另行计入。
达到每台独立配置的月度预算的 90% 时停止新增测速，基础监控继续；提高预算不会自动启用测速或增加测试频次。
这是程序的保守额度，实际供应商流量账单还受重传、计费口径及其他业务影响，应以供应商账单复核。

页面说明：以下测试数据仅供参考。实际体验受本地网络环境、测速节点服务器、测试时间段、网络路由及拥塞等多种因素影响，不代表所有用户的实际速度或套餐峰值带宽。每条记录保留测试时间、目标城市与名称、有效样本数；测试条件为 IPv4 直连、单连接 HTTPS，不经过代理。

2026-12-10 对国内公开测速目录执行有限流量的连接和上传验证，首批 HTTPS 节点均未得到有效双向结果（超时、DNS 失效或证书过期）。每周定时器和三次中位数统计可预先部署，但 `speed_enabled` 必须保持关闭，直到固定目标验证通过；不能将“已部署定时器”称为“已开始正式测速”。

只有先获得目标运营方允许的下载与上传地址后，才修改每台机器的私有配置：

```json
{
  "speed_enabled": true,
  "speed_status": "scheduled",
  "targets": [{
    "operator": "ct",
    "city": "实际城市",
    "name": "实际测量服务器名称",
    "download_url": "https://approved.example/data",
    "upload_url": "https://approved.example/upload",
    "automation_allowed": true,
    "permission_source": "允许自动测试和公开结果的说明或授权记录"
  }]
}
```

`operator` 为 `ct` / `cu` / `cm`，每家最多一个固定目标；不能凭名字猜归属。
上面只是配置片段；应保留原有 `node_id`、`token`、`api_url`、`monthly_budget_bytes`。
同一测试应对两台 VPS 使用相同运营商、城市和目标，记录失败，禁止失败后换快节点再报成功。

## 服务器操作

```sh
systemctl status kjxv-monitor.service
journalctl -u kjxv-monitor.service -n 10 --no-pager
systemctl list-timers 'kjxv-benchmark-*'
systemctl status kjxv-probes.timer
# 仅在目标获准且已配置后进行首轮真实检查：
systemctl start kjxv-benchmark@manual.service
# 暂停测速：
systemctl disable --now kjxv-benchmark-day.timer kjxv-benchmark-peak.timer
# 停止基础监控：
systemctl disable --now kjxv-monitor.service
```

`/var/lib/kjxv-monitor/budget.json` 保存月度保守记账，请不要删它来重新获得额度。
`outbox/` 的记录只有上报成功后才删除；云端按 ID 去重。
历史资源每 5 分钟留最后一条，保留 30 天；公共接口展示 24 小时资源历史和 7 天测速记录。
不要将月预算、当前网卡流量和套餐总流量混为一谈。

## 本地检查与发布

```sh
node --test monitoring/worker.test.mjs
python -m unittest discover -s monitoring -p test_*.py
mkdocs build --strict --site-dir /tmp/kjxv-monitor-preview
```

Windows 使用 `py -3.11` 代替 `python`。构建应写到仓库外，避免修改已跟踪的 `site/`。
界面已切换为参考站点使用的 Glyphscape 开源主题：源码在 `monitoring/theme/`。
运行 `npm run build:blog --prefix monitoring/theme` 更新 `docs/vps/app/` 和 `overrides/vps.html`，再构建 MkDocs。
`docs/vps/index.md` 仍提供博客导航入口。界面改动参见 `monitoring/theme/KJXV-CHANGES.md`。
Worker 绑定 D1 为 `DB`；`schema.sql` 不包含 token。每天运行 scheduled 清理 30 天前的数据。
向博客默认分支提交会通过现有 GitHub Actions 发布；Worker 更新需单独上传模块，不能仅改博客源码。

## 探针延迟

`probes.py` 与 `kjxv-probes.timer` 独立运行，每分钟一轮，每个目标三包、每包 56 字节 ICMP 载荷，IPv4 固定地址。进程最多运行 6 秒。
不同时使用 ping 的 `-c` 和 `-w`，避免部分 iputils 版本在丢包时继续补发直到收到三次回复；采样器限制最多三次发送，超过三次的异常统计不作为有效采样。八台 VPS 使用相同的有界采样实现。
仅探针的短时服务拥有 `CAP_NET_RAW`；基础监控进程没有增加权限。
探针输出 `/var/lib/kjxv-monitor/probes.json`，由基础监控一并上报。无响应记为超时，执行错误与丢包分开，三分钟未更新不作为当前延迟。

| 项目 | 测试点 | 城市 |
|---|---|---|
| 电信 | 202.96.209.133 | 上海 |
| 联通 | 202.106.50.1 | 北京 |
| 移动 | 211.136.112.200 | 上海 |
| Cloudflare | 1.1.1.1 | Anycast 就近节点 |

地址归属参考 APNIC RDAP 注册信息与公开网络测试资料。城市不同，延迟不应当用于三家运营商间的直接排名。
页面中的延迟是 VPS 到指定测试点的平均往返值，不能代表访客到 VPS 的延迟，也不证明所填线路类型。
同一运营商在两台 VPS 上使用相同固定目标，采样失败后不会临时切换到更快目标。
首页色块读取近两小时的五分钟采样区间，最多 20 个；当前值来自最新一分钟采样。历史不足的区间留空。
公共状态接口缓存 20 秒，限制访客刷新对 D1 的影响。

## 线路核验记录

2026-12-08 使用官方 NextTrace v1.7.7，在两台 VPS 各执行 6 次有限跳数、有限包数的回程测试。
工具安装到 `/opt/kjxv-monitor/tools/`，下载后校验官方 GitHub Release 的 SHA-256；不修改现有代理或防火墙配置。
原始 JSON 保存在各 VPS `/var/lib/kjxv-monitor/route-audit/`，目录与记录由 root 私有持有；不进入公开博客。
可公开的判断依据保存在 `monitoring/theme/src/lib/route-audits.json`，不包含 VPS 登录地址或凭据。

| VPS | 电信 | 联通 | 移动 |
|---|---|---|---|
| BWG | CN2 | 9929 | 9929 跨网 |
| JTTI | 国际段待核验 | 国际段待核验 | 国际段待核验 |
| Panstar 德国 | 9929 跨网 | 10099；国内 9929 段待核验 | 9929 跨网 |
| Panstar 新加坡 | 国际段待核验 | 国际段待核验 | CMI（AS58453） |
| Panstar 美国 | CN2 | 9929 | CMIN2（AS58807） |

Panstar 三台均使用 ICMP 和 TCP/53 对相同固定目标进行有限跳数测试；德国联通额外复核一次 ICMP。
德国联通的 210.78.* 关键跳点没有返回 ASN，当前仅标注可确认的国际段 AS10099，不将套餐名称当作 9929 的证据。
新加坡电信仅显示国内 AS4134、联通隐藏国际骨干，暂不填完整线路。新加坡移动与美国移动分别出现 AS58453 和 AS58807。
CMI / CMIN2 的 ASN 命名参见[中国移动国际 IP Transit/DIA 产品资料](https://mainwebapi.cmi.chinamobile.com/uploads/template/20251216272c9a10af6d23e3b7c459e04e91bf4b.pdf)。

BWG 电信的 ICMP 和 TCP 路由均出现连续 `59.43.*` CN2 跳点，不据此进一步承诺 GIA/GT。
联通两轮出现 AS10099 → AS9929；移动两轮先走 AS9929，再进入移动网络，不能写成 CMIN2。
JTTI 可见国内 AS4134、AS4837、AS9808 等跳点，国际段多数不回应；ICMP 与 TCP 可见段也不完全相同，所以卡片暂不填写具体国际线路。
这些是指定目标在指定时间的回程观测，不代表去程已测，也不代表所有城市永远使用同一路径。
