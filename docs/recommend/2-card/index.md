---
hide:
  - navigation
  - toc
---

<!-- 上一版排版在同目录 index.md.bak。若要恢复，用该文件换回 index.md。 -->

<style>
  .md-content__inner:has(.card-page) { max-width: 1080px !important; margin: 0 auto !important; }
  .md-content .card-page h1 { margin: 0 0 0.35rem; font-size: 26px; font-weight: 700; line-height: 1.35; text-align: center !important; }
  .card-page { min-width: 0; color: var(--site-ink); }
  .card-page h2 { margin: 1.5rem 0 0.55rem; font-size: 15px; font-weight: 700; line-height: 1.4; text-align: left; scroll-margin-top: 4.5rem; }
  .card-page p { margin: 0; }
  .card-page .card-back { margin: 0 0 0.7rem; }
  .card-page .card-back a { color: var(--site-muted); font-size: 12px; line-height: 1.5; text-decoration: none; }
  .card-page .card-back a:hover { color: var(--site-teal); }
  .card-page .card-lead,
  .card-page .card-section-note { color: var(--site-muted); font-size: 13px; line-height: 1.6; }
  .card-page .card-section-note { margin: 0 0 0.65rem; }
  .card-page .card-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .card-page .card-item { display: flex; flex-direction: column; align-items: stretch; gap: 6px; min-width: 0; height: 100%; padding: 16px; border: 1px solid var(--site-line); border-radius: 16px; background: var(--site-paper); }
  .card-page .card-item__top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
  .card-page .card-item__name { color: var(--site-ink); font-size: 14px; font-weight: 700; line-height: 24px; }
  .card-page .card-item__alias { color: var(--site-muted); font-size: 12px; line-height: 1.5; }
  .card-page .card-item__tag { display: inline-flex; align-self: flex-start; align-items: center; margin-top: 2px; padding: 2px 8px; border-radius: 7px; background: color-mix(in srgb, var(--site-teal) 14%, var(--site-paper)); color: var(--site-ink); font-size: 12px; font-weight: 650; line-height: 1.5; }
  .card-page .card-item__tag strong { color: var(--site-teal); font-weight: 700; }
  .card-page .card-item__body { color: var(--site-ink); font-size: 13px; line-height: 1.5; }
  .card-page .card-item__body p + p { margin-top: 4px; }
  .card-page .card-price { flex: 0 0 auto; color: var(--site-ink); font-size: 16px; font-weight: 700; line-height: 24px; white-space: nowrap; }
  .card-page .card-item__foot { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; margin-top: auto; padding-top: 8px; }
  .card-page .card-code { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; padding: 2px 8px; border-radius: 7px; background: color-mix(in srgb, var(--site-teal) 12%, var(--site-paper)); color: var(--site-ink); font-size: 12px; line-height: 1.4; }
  .card-page .card-code__label { font-weight: 650; }
  .card-page .card-code code { padding: 0; background: transparent; color: inherit; font-size: 12px; font-weight: 700; }
  .card-page .card-keep { white-space: nowrap; }
  .card-page .card-actions { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
  .card-page .card-actions__row { display: flex; flex-wrap: wrap; gap: 6px; }
  .card-page .card-actions a { display: inline-flex !important; align-items: center; justify-content: center; gap: 4px !important; min-height: 28px; margin: 0 !important; padding: 0 12px !important; border: 1px solid var(--site-line) !important; border-radius: 10px !important; background: transparent !important; color: var(--site-ink) !important; font-size: 12px !important; font-weight: 650 !important; line-height: 1.3; text-align: center; text-decoration: none !important; }
  .card-page .card-actions a svg { width: 14px; height: 14px; flex: none; }
  .card-page .card-actions a.card-primary { border-color: var(--site-teal) !important; background: var(--site-teal) !important; color: #fff !important; }
  .card-page .card-actions a.card-primary:hover { border-color: transparent !important; background: color-mix(in srgb, var(--site-teal) 78%, var(--site-navy-deep)) !important; color: #fff !important; }
  .card-page .card-actions a:not(.card-primary):hover { border-color: var(--site-teal) !important; color: var(--site-teal) !important; }
  .card-page .card-notes { display: flex; flex-direction: column; gap: 8px; margin-top: 0.35rem; color: var(--site-ink); font-size: 13px; line-height: 1.6; }
  .card-page .card-notes strong { font-weight: 700; }
  [data-md-color-scheme="slate"] .card-page { --md-typeset-a-color: var(--site-teal); }
  [data-md-color-scheme="slate"] .card-page .card-actions a.card-primary { color: var(--site-navy-deep) !important; }
  [data-md-color-scheme="slate"] .card-page .card-actions a.card-primary:hover { color: #fff !important; }
  .card-page a:focus-visible { outline: 2px solid var(--site-teal); outline-offset: 2px; }
  @media screen and (max-width: 40em) {
    .card-page .card-list { grid-template-columns: 1fr; }
    .card-page .card-price { white-space: normal; }
  }
</style>

<div class="card-page">

<p class="card-back"><a href="../">← 返回推荐资源</a></p>

<h1>跨境虚拟／实体银行卡推荐</h1>

<p class="card-lead">解决海外消费、AI 订阅（ChatGPT／Gemini）、软件扣费以及数字资产合规出金。下面是目前经过实测、比较稳定的卡片。</p>

<h2 id="card-bybit">Bybit U卡</h2>

<p class="card-section-note">两张都是 Bybit 官方万事达卡，直接扣除账户内的 USDT／USDC。差别在发行地区、申请证件，以及微信和 ChatGPT 的实测结果。</p>

<div class="card-list">

<article class="card-item">
  <div class="card-item__top">
    <div>
      <p class="card-item__name">Bybit U卡</p>
      <p class="card-item__alias">格鲁吉亚卡</p>
    </div>
    <p class="card-price">0 开卡费</p>
  </div>
  <p class="card-item__tag">可凭<strong>大陆护照</strong>申请</p>
  <div class="card-item__body">
    <p>Bybit 官方发行的加密货币万事达卡，直接扣除交易所账户内的 USDT／USDC，无需先换成法币。</p>
    <p>无年费、无月费。首月充值 ≥100 美元可获得 10% 消费返现（限时活动），消费手续费为 0。</p>
    <p>申请证件：大陆护照。</p>
    <p>AI 订阅：目前实测可以顺利订阅 GPT。使用的人变多之后，不确定 GPT 官方会不会限制。</p>
    <p>日常支付：Google Pay、PayPal、微信、支付宝都可以。</p>
    <p>其他：全球万事达线下刷卡、ATM 取现（需邮寄实体卡）。</p>
    <p>邀请福利：首月消费超过 100 USDT，可获得 10 USDT 空投。</p>
  </div>
  <div class="card-item__foot">
    <p class="card-code"><span class="card-code__label">邀请码：</span><code>4ORD8O3</code></p>
    <div class="card-actions">
      <div class="card-actions__row">
        <a class="card-primary" href="https://partner.bybit.com/b/XIAOV001">官方申请</a>

--8<-- "includes/videos.md:bybit_gljy"

      </div>
    </div>
  </div>
</article>

<article class="card-item">
  <div class="card-item__top">
    <div>
      <p class="card-item__name">Bybit U卡</p>
      <p class="card-item__alias">哈萨克斯坦卡</p>
    </div>
    <p class="card-price">0 开卡费</p>
  </div>
  <p class="card-item__tag">可凭<strong>身份证</strong>或<strong>大陆护照</strong>申请</p>
  <div class="card-item__body">
    <p>Bybit 官方发行的加密货币万事达卡，直接扣除交易所账户内的 USDT／USDC，无需先换成法币。</p>
    <p>无年费、无月费。首月充值 ≥100 美元可获得 10% 消费返现（限时活动），消费手续费为 0。</p>
    <p>申请证件：身份证、大陆护照。</p>
    <p>AI 订阅：ChatGPT 部分卡段不稳定。如果绑卡失败，先把卡绑到 PayPal，订阅时再选 PayPal 支付，有成功案例。</p>
    <p>日常支付：Google Pay、PayPal、支付宝可以；微信不可以。</p>
    <p>其他：全球万事达线下刷卡、ATM 取现（需邮寄实体卡）。</p>
    <p>邀请福利：首月消费超过 100 USDT，可获得 10 USDT 空投。</p>
  </div>
  <div class="card-item__foot">
    <p class="card-code"><span class="card-code__label">邀请码：</span><code>4ORD8O3</code></p>
    <div class="card-actions">
      <div class="card-actions__row">
        <a class="card-primary" href="https://partner.bybit.com/b/XIAOV001">官方申请</a>

--8<-- "includes/videos.md:Bybitcard"

      </div>
    </div>
  </div>
</article>

</div>

<h2 id="card-notes">使用注意</h2>

<div class="card-notes">
  <p><strong>订阅 ChatGPT／Gemini。</strong>绑卡失败不一定是卡片本身，也可能是网络 IP 被拉黑、账号问题，或订阅平台有了新的风控。绑卡时尽量让 IP 定位和填写的账单地址（免税州）一致。</p>
  <p><strong>用 PayPal 再试一次。</strong>订阅 GPT 时如果提示绑卡失败，可以先把卡绑到 PayPal，订阅时选择 PayPal 支付，已有成功案例。</p>
  <p><strong>留一点余额。</strong>首次绑定 Google Pay 或 PayPal 时，系统会先扣 1 到 5 美元做验证，随后退还。卡里要有少量余额，不要零余额绑卡。</p>
</div>

</div>

--8<-- "includes/links.md"
