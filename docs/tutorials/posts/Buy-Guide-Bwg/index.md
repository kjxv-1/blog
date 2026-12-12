---
title: 搬瓦工 VPS 购买与首次使用图文教程
description: 按截图看搬瓦工怎么下单付款，以及进 KiwiVM 装系统和查看 SSH 信息。
tutorial: true
slug: bwg
cover: images/fm.png
date: 2026-11-04
updated: 2026-12-12
tags: [VPS购买与首次使用教程]
pin: true
---

<!-- 上一版在同目录 index.md.bak。若要恢复，用该文件换回 index.md。 -->

[← 返回 VPS 推荐表](../../../recommend/1-vps/index.md) · [查看搬瓦工套餐对比](../../../tools/2026-04-25-VPS-banwagong.md)

# 搬瓦工：购买与装系统

购买截图是电子商务系列，装系统截图是另一台机器。价格和机房以自己的页面为准。

👉 **[进入搬瓦工官网](https://bwh81.net/aff.php?aff=81595)**

## 选择系列和机房 { #bwg-purchase }

先选系列，再选地区和数据中心。图里选的是电子商务 VPS。

![选择系列和机房](images/purchase-01-series.png)

## 选择周期和地点

选计费周期和机房，再加入购物车。图里是季付、洛杉矶 DC9 CN2GIA。

![选择周期和地点](images/purchase-02-cycle-location.png)

## 核对购物车

核对产品、机房、周期和金额，再点结账。没有优惠码就留空。

![购物车](images/purchase-03-cart.png)

## 填写账户

填自己能收信的邮箱和网站登录密码。这是网站账户密码，不是 SSH 密码。

![填写账户](images/purchase-04-account.png)

## 提交订单

选付款方式。公用 SSH 密钥可以不填。勾选条款后点完整订单。

![提交订单](images/purchase-05-submit-order.png)

## 联系验证

如果出现验证页，把邮箱里的验证码填进去。没有这一页就继续付款。

![联系验证](images/purchase-06-verification.png)

## 打开账单

核对这张未付款账单，点付款。

![未付款账单](images/purchase-07-invoice.png)

## 选择支付方式

图里用的是支付宝，也可以选页面上的其他方式。

![选择支付宝](images/purchase-08-payment-method.png)

## 完成支付

扫自己订单上的二维码。不要扫教程截图里的码。

![支付页面](images/purchase-09-payment.png)

## 进入我的服务 { #bwg-first-use }

登录后从客户区的 Services 进入 My Services。

![我的服务](images/first-use-01-my-services.png)

## 打开 KiwiVM

在这台 VPS 右侧点齿轮，选 Open KiwiVM。

![打开 KiwiVM](images/first-use-02-kiwivm.png)

## 装系统前先停止

只想看 IP 就不要做这一步。要装系统，先在 Main controls 里点 Stop。

![停止服务器](images/first-use-03-stop.png)

## 安装系统

在 Install new OS 里选系统。图里是 ubuntu-24.04。勾选清除数据后点 Reload。这一步会清空原有数据。

![安装系统](images/first-use-04-install-os.png)

## 保存新密码

复制这一次生成的 root 密码和 SSH 端口，再点 Go back。

![保存密码和端口](images/first-use-05-password.png)

## 查看连接信息 { #bwg-connect }

回到 Main controls，看公网 IP 和 SSH 端口。用户名是 root，密码用上一步保存的那一个。

![查看 IP 和端口](images/first-use-06-connect.png)
