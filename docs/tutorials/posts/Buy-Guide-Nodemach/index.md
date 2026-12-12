---
title: NodeMach 注册与购买图文教程
description: 按截图看邀请注册、产品分类，以及 VPS 装系统和查看连接信息。
tutorial: true
slug: nodemach
cover: images/fm.png
date: 2026-10-24
updated: 2026-12-12
tags: [VPS购买与首次使用教程]
pin: true
---

<!-- 上一版在同目录 index.md.bak。若要恢复，用该文件换回 index.md。 -->

[← 返回 VPS 推荐表](../../../recommend/1-vps/index.md)

# NodeMach：注册与装系统

先从邀请入口注册，再区分产品。下面的装系统以 Ubuntu Server 24.04 为例。

👉 **[进入 NodeMach 邀请注册入口](https://www.nodemach.com/welcome?vcd=9467e966)**

## 第一步：注册

打开后先确认绿色提示「小V的专属邀请，注册即享终身95折」，再填用户名、邮箱和密码。

![邀请注册页](images/nodemach注册.png)

## 第二步：选产品类型

登录后点顶部「产品服务」。下面的 CN2 GIA 是机房 IP，不是住宅 IP。

![产品分类](images/nodemach套餐介绍.png)

## 打开已购买的 VPS { #vps-first-use }

在会员中心「我的服务」里点这台 VPS。安装会清空这台机器上的数据。

![打开已购 VPS](images/first-use-01-server.png)

## 进入控制面板

在「系统管理」里点「进入控制面板」。

![进入控制面板](images/first-use-02-control-panel.png)

## 填写服务器名称

顶部进 Servers。Name 只是自己认的备注，例如 `Node`。

![填写服务器名称](images/first-use-03-04-server-name.png)

## 选择系统

展开 Ubuntu，选 Ubuntu Server 24.04 LTS Minimal。

![选择 Ubuntu 24.04](images/first-use-05-operating-system.png)

## 安装系统

核对版本后点底部的 Install。本例没填 SSH 密钥，密码会发到邮箱。

![点击安装](images/first-use-06-install.png)

## 从邮件里看连接信息

打开安装完成的邮件，看 IP、端口、用户名和密码，填进 SSH 客户端。用自己邮件里的信息。

![安装完成邮件](images/first-use-07-connection-email.png)
