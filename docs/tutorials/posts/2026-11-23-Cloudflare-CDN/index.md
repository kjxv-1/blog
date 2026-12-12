---
title: Cloudflare CDN 中转图文教程｜3X-UI 配置 WebSocket＋TLS
description: 按截图看域名接入、橙色代理和严格加密，以及证书、入站和客户端怎么对。
tutorial: true
slug: cloudflare-cdn
cover: images/fm.png
date: 2026-11-23
updated: 2026-12-12
tags: [网络搭建, Cloudflare]
pin: false
draft: false
---

<!-- 上一版在同目录 index.md.bak。若要恢复，用该文件换回 index.md。 -->

# Cloudflare CDN 中转

客户端先连 Cloudflare，再由 Cloudflare 转到 VPS。下面按 VLESS＋WebSocket＋TLS 来看。操作截图是 2022 年的界面。

👉 **[打开 Cloudflare 控制台](https://dash.cloudflare.com/)**

## 先看连接路径

左边是客户端到 Cloudflare，右边是 Cloudflare 到 VPS。访问外网时仍从 VPS 出去。

![连接路径](images/01-network.svg)

## 登录

用自己的账号登录。没有账号就先注册。

![登录页](images/source-01.webp)

## 添加站点

左侧进网站，点添加站点。现在的界面也可能写成域名或接入域名。

![添加站点](images/source-02.webp)

## 填写主域名

填自己的主域名。图里的 baidu.com 只是演示。

![填写主域名](images/source-03.webp)

## 选择套餐

跟着做普通中转，选底部的 Free。

![选择免费方案](images/source-04.webp)

## 核对已有解析

已有网站或邮箱的，先补齐现有记录再继续。空列表只是原文示例。

![核对 DNS 记录](images/source-05.webp)

## 更换名称服务器

复制自己页面上的 Nameserver，到域名注册商处更换。不要照抄图里的名称。

![名称服务器](images/source-06.webp)

## 旧版向导：自动 HTTPS 重写

下面五张是旧版快速入门。现在没有这个向导，就直接去做解析。

![自动 HTTPS 重写](images/source-07.webp)

## 旧版向导：始终使用 HTTPS

这是把网页 HTTP 转到 HTTPS，不是接通节点的必选项。

![始终使用 HTTPS](images/source-08.webp)

## 旧版向导：Auto Minify

这个压缩开关已经不用了，跳过。

![Auto Minify](images/source-09.webp)

## 旧版向导：Brotli

这个独立开关也已经不用了，跳过。

![Brotli](images/source-10.webp)

## 旧版向导：完成

点完成只是结束旧向导，节点还没配好。

![完成旧向导](images/source-11.webp)

## 打开添加记录

进这个域名的 DNS，点添加记录。

![添加记录入口](images/source-13.webp)

## 添加 A 记录

类型选 A，名称用自己的，IP 填自己的 VPS，云朵选橙色，然后保存。不要把端口写进这里。

![填写 A 记录](images/source-14.webp)

## 确认已代理

保存后这一条应是橙色云朵。灰色只是解析，不会中转。

![已代理状态](images/source-15.webp)

## 分清两段证书

边缘证书给客户端用。源站证书装在 VPS 上，给 Cloudflare 回源时验证。

![两段证书](images/03-tls.svg)

## 做源站证书

没有现成证书时，到 SSL/TLS → 源站服务器创建，格式选 PEM。私钥只放在自己的服务器上。

## 配入站

在 3X-UI 新建一条 VLESS。传输选 WebSocket，安全选 TLS，端口用 443。路径和域名要和客户端写成一样。

## 加密模式选完全（严格）

源站证书准备好后，在 SSL/TLS 概述里选完全（严格）。

![完全严格](images/source-12.webp)

## 客户端照着填

地址、Host、SNI 都用自己的节点域名。协议 VLESS，传输 ws，TLS 打开，UUID 和路径与入站一致。

![客户端参数](images/04-settings.svg)

## 看是否生效

用自己的域名做解析，结果应落到 Cloudflare 的地址。再用客户端实际打开网页试一次。

连不上时，按解析、端口、证书、路径这几项对一下。

截图来自 [ifeng／HiFeng's Blog 原文](https://www.hicairo.com/post/24)，许可为 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)。节点安装可看 [3X-UI 视频文档](../../../blog/posts/2026-10-16-3x-ui/index.md)。
