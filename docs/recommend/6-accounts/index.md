---
hide:
  - navigation
  - toc
---

<!-- 上一版表格在同目录 index.md.bak。若要恢复，用该文件换回 index.md。 -->

<style>
  .md-content__inner:has(.accounts-recommend-page) { max-width: 1080px !important; margin: 0 auto !important; }
  .md-content .accounts-recommend-page h1 { margin: 0 0 0.35rem; font-size: 26px; font-weight: 700; line-height: 1.35; text-align: center !important; }
  .accounts-recommend-page { min-width: 0; color: var(--site-ink); }
  .accounts-recommend-page h1 span { white-space: nowrap; }
  .accounts-recommend-page .accounts-tip { display: none; }
  .accounts-recommend-page .accounts-notes { margin-top: 1.85rem; padding-top: 0.9rem; border-top: 1px solid var(--site-line); }
  .accounts-recommend-page .accounts-notes h2 { margin: 0 0 12px; font-size: 20px; font-weight: 700; line-height: 1.4; text-align: center; }
  .accounts-recommend-page p { margin: 0; }
  .accounts-recommend-page .accounts-back { margin: 0 0 0.7rem; }
  .accounts-recommend-page .accounts-back a { color: var(--site-muted); font-size: 12px; line-height: 1.5; text-decoration: none; }
  .accounts-recommend-page .accounts-back a:hover { color: var(--site-teal); }
  .accounts-recommend-page .accounts-lead { margin-bottom: 24px; text-align: center; color: var(--site-muted); font-size: 13px; line-height: 1.6; }
  .accounts-recommend-page .accounts-notes p { font-size: 13px; line-height: 1.6; }
  .accounts-recommend-page .accounts-notes p + p { margin-top: 10px; }
  .accounts-recommend-page .accounts-notes strong { margin-right: 0.75em; font-weight: 700; }
  .accounts-recommend-page .accounts-notes a { white-space: nowrap; }
  .accounts-recommend-page .accounts-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .accounts-recommend-page .accounts-card { display: flex; flex-direction: column; align-items: stretch; gap: 6px; min-width: 0; height: 100%; padding: 16px; border: 1px solid var(--site-line); border-radius: 16px; background: var(--site-paper); }
  .accounts-recommend-page .accounts-card__top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
  .accounts-recommend-page .accounts-card__name { color: var(--site-ink); font-size: 14px; font-weight: 700; line-height: 24px; }
  .accounts-recommend-page .accounts-card__alias,
  .accounts-recommend-page .accounts-card__tag { color: var(--site-muted); font-size: 12px; line-height: 1.5; }
  .accounts-recommend-page .accounts-card__body { color: var(--site-ink); font-size: 13px; line-height: 1.5; }
  .accounts-recommend-page .accounts-card__body p + p { margin-top: 4px; }
  .accounts-recommend-page .accounts-card__body strong { color: #c4342d; font-weight: 700; }
  .accounts-recommend-page .accounts-price { flex: 0 0 auto; color: #c4342d; font-size: 16px; font-weight: 700; line-height: 24px; text-align: right; white-space: nowrap; }
  .accounts-recommend-page .accounts-card__foot { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; margin-top: auto; padding-top: 8px; }
  .accounts-recommend-page .accounts-offer { margin: 0; color: var(--site-ink); font-size: 12px; font-weight: 700; line-height: 1.5; }
  .accounts-recommend-page .accounts-offer code { padding: 0 2px; background: transparent; color: var(--site-teal); font-size: 12px; font-weight: 700; }
  .accounts-recommend-page .accounts-code { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; padding: 2px 8px; border-radius: 7px; background: color-mix(in srgb, var(--site-teal) 12%, var(--site-paper)); color: var(--site-ink); font-size: 12px; line-height: 1.4; }
  .accounts-recommend-page .accounts-code__label { font-weight: 650; }
  .accounts-recommend-page .accounts-code code { padding: 0; background: transparent; color: var(--site-teal); font-size: 12px; font-weight: 700; }
  .accounts-recommend-page .accounts-actions { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
  .accounts-recommend-page .accounts-actions__row { display: flex; flex-wrap: wrap; gap: 6px; }
  .accounts-recommend-page .accounts-actions a { display: inline-flex !important; align-items: center; justify-content: center; gap: 4px !important; min-height: 28px; margin: 0 !important; padding: 0 12px !important; border: 1px solid var(--site-line) !important; border-radius: 10px !important; background: transparent !important; color: var(--site-ink) !important; font-size: 12px !important; font-weight: 650 !important; line-height: 1.3; text-align: center; text-decoration: none !important; }
  .accounts-recommend-page .accounts-actions a.accounts-primary { border-color: var(--site-teal) !important; background: var(--site-teal) !important; color: #fff !important; }
  .accounts-recommend-page .accounts-actions a.accounts-primary:hover { border-color: transparent !important; background: color-mix(in srgb, var(--site-teal) 78%, var(--site-navy-deep)) !important; color: #fff !important; }
  [data-md-color-scheme="slate"] .accounts-recommend-page { --md-typeset-a-color: var(--site-teal); }
  [data-md-color-scheme="slate"] .accounts-recommend-page .accounts-card__body strong,
  [data-md-color-scheme="slate"] .accounts-recommend-page .accounts-price { color: #ff7a72; }
  [data-md-color-scheme="slate"] .accounts-recommend-page .accounts-actions a.accounts-primary { color: var(--site-navy-deep) !important; }
  [data-md-color-scheme="slate"] .accounts-recommend-page .accounts-actions a.accounts-primary:hover { color: #fff !important; }
  .accounts-recommend-page a:focus-visible { outline: 2px solid var(--site-teal); outline-offset: 2px; }
  /* 仅在双栏最后一行有空位时显示提示，始终排在所有平台之后。 */
  @media screen and (width > 40em) {
    .accounts-list:has(> .accounts-card:last-of-type:nth-of-type(odd)) > .accounts-tip {
      display: block;
      order: 1;
      align-self: center;
      padding: 16px;
      font-size: 13px;
      line-height: 1.7;
      text-align: center;
      text-wrap: balance;
    }
  }
  @media screen and (max-width: 40em) {
    .md-content .accounts-recommend-page h1 { font-size: clamp(18px, 5.2vw, 26px); text-wrap: balance; }
    .accounts-recommend-page .accounts-notes { margin-top: 24px; }
    .accounts-recommend-page .accounts-notes strong { display: block; }
    .accounts-recommend-page .accounts-list { grid-template-columns: 1fr; }
    .accounts-recommend-page .accounts-price { white-space: normal; }
  }
</style>

<div class="accounts-recommend-page">

<p class="accounts-back"><a href="../">← 返回推荐资源</a></p>

<h1>海外账号购买、<span>短租</span>与代充平台推荐</h1>
<p class="accounts-lead">商品规格、库存和优惠以下单页面为准。</p>

<div class="accounts-list">

<article class="accounts-card">
  <div class="accounts-card__top">
    <p class="accounts-card__name">账号星球</p>
  </div>
  <div class="accounts-card__body">
    <p>主营海外成品账号和订阅代充。首页热卖的账号有<strong>苹果 ID、Telegram 和谷歌账号</strong>。</p>
    <p>选购 AI 会员时，可以在交易市场对比多家卖家的报价、平均发货时间和好评率。</p>
  </div>
  <div class="accounts-card__foot">
    <div class="accounts-actions">
      <p class="accounts-offer">优惠信息：进站免费领取 5 元立减券</p>
      <div class="accounts-actions__row">
        <a class="accounts-primary" href="https://accboy7kjxv.acceboy.com/">官网／注册入口</a>
      </div>
    </div>
  </div>
</article>

<article class="accounts-card">
  <div class="accounts-card__top">
    <div>
      <p class="accounts-card__name">账号市集</p>
      <p class="accounts-card__alias">AccMart</p>
    </div>
  </div>
  <div class="accounts-card__body">
    <p>主营 TikTok、Facebook 和 Instagram 成品号。<strong>TikTok 可按地区和注册时长选购</strong>，可选满一个月、半年或一年的账号。</p>
    <p>标有“自动发货”的商品，付款后通常就能在“我的订单”里查看账号。另有 ChatGPT Plus 和 Pro 直充。</p>
  </div>
  <div class="accounts-card__foot">
    <div class="accounts-actions">
      <p class="accounts-offer">优惠信息：点击下方按钮注册即享 88 折，无需优惠码</p>
      <div class="accounts-actions__row">
        <a class="accounts-primary" href="https://www.accmart.top/register?invite=D28CC6FDC3AE">官网／注册入口</a>
      </div>
    </div>
  </div>
</article>

<article class="accounts-card">
  <div class="accounts-card__top">
    <div>
      <p class="accounts-card__name">环球巴士</p>
      <p class="accounts-card__alias">GoingBus</p>
    </div>
  </div>
  <div class="accounts-card__body">
    <p>只想用几天？在<strong>“借个号”可用会员积分短租 90 多种账号</strong>，包括美区和港区 Apple ID、Netflix、Disney+、Perplexity、Office 365 等。</p>
    <p>想下载小火箭（Shadowrocket），借号前先向客服确认该 Apple ID 是否已购这款应用。</p>
    <p><strong>ChatGPT Plus 可合租，也可充到自己的账号</strong>。另有 YouTube Premium 个人会员充值。</p>
  </div>
  <div class="accounts-card__foot">
    <div class="accounts-actions">
      <p class="accounts-offer">优惠信息：<code>xvkj</code></p>
      <div class="accounts-actions__row">
        <a class="accounts-primary" href="https://cn.goingbus.com/buy?s=52Gneh0lWM">官网／注册入口</a>
      </div>
    </div>
  </div>
</article>

<p class="accounts-tip">如有疑问，请先通过平台官网<strong>咨询客服</strong>，确认后再下单。</p>

</div>

<section class="accounts-notes">
  <h2>购买与租用提醒</h2>
  <p><strong>下单前</strong>先向平台客服确认账号地区、使用期限和售后范围。</p>
  <p><strong>购买独享账号</strong>首次登录后尽快修改初始密码，绑定自己的找回邮箱或手机号。租用或共享的账号不要改密。</p>
  <p><strong>登录环境</strong>尽量使用稳定的网络，避免频繁切换登录地区。需要长期固定 IP 时，可参考 <a href="../3-isp/">静态住宅 IP</a>。</p>
</section>

</div>
