---
hide:
  - navigation
  - toc
---

<!-- 上一版排版在同目录 index.md.bak。若要恢复，用该文件换回 index.md。 -->

<style>
  .md-content__inner:has(.isp-recommend-page) { max-width: 1080px !important; margin: 0 auto !important; }
  .md-content .isp-recommend-page h1 { margin: 0 0 0.35rem; font-size: 26px; font-weight: 700; line-height: 1.35; text-align: center !important; }
  .isp-recommend-page { min-width: 0; color: var(--site-ink); }
  .isp-recommend-page h2 { margin: 1.5rem 0 0.55rem; font-size: 15px; font-weight: 700; line-height: 1.4; text-align: left; scroll-margin-top: 4.5rem; }
  .isp-recommend-page p { margin: 0; }
  .isp-recommend-page .isp-back { margin: 0 0 0.7rem; }
  .isp-recommend-page .isp-back a { color: var(--site-muted); font-size: 12px; line-height: 1.5; text-decoration: none; }
  .isp-recommend-page .isp-back a:hover { color: var(--site-teal); }
  .isp-recommend-page .isp-lead { max-width: 46em; color: var(--site-muted); font-size: 13px; line-height: 1.6; }
  .isp-recommend-page .isp-choices { display: flex; flex-wrap: wrap; gap: 8px; margin: 0.75rem 0 0; }
  .isp-recommend-page .isp-choice { display: inline-flex; align-items: center; min-height: 26px; padding: 4px 12px; border: 1px solid var(--site-line); border-radius: 999px; background: var(--site-paper); color: var(--site-ink); font-size: 12px; font-weight: 650; line-height: 1.4; text-decoration: none; }
  .isp-recommend-page .isp-choice:hover { border-color: var(--site-teal); color: var(--site-teal); }
  .isp-recommend-page .isp-choice-note,
  .isp-recommend-page .isp-section-note,
  .isp-recommend-page .isp-follow { color: var(--site-muted); font-size: 13px; line-height: 1.6; }
  .isp-recommend-page .isp-choice-note { margin: 0.65rem 0 0; }
  .isp-recommend-page .isp-section-note { margin: 0 0 0.65rem; }
  .isp-recommend-page .isp-follow { margin-top: 0.65rem; color: var(--site-ink); }
  .isp-recommend-page .isp-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .isp-recommend-page .isp-card { display: flex; flex-direction: column; align-items: stretch; gap: 6px; min-width: 0; height: 100%; padding: 16px; border: 1px solid var(--site-line); border-radius: 16px; background: var(--site-paper); }
  .isp-recommend-page .isp-card__top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
  .isp-recommend-page .isp-card__name { color: var(--site-ink); font-size: 14px; font-weight: 700; line-height: 24px; }
  .isp-recommend-page .isp-card__alias,
  .isp-recommend-page .isp-card__tag { color: var(--site-muted); font-size: 12px; line-height: 1.5; }
  .isp-recommend-page .isp-card__body { color: var(--site-ink); font-size: 13px; line-height: 1.5; }
  .isp-recommend-page .isp-card__body p + p { margin-top: 4px; }
  .isp-recommend-page .isp-price { flex: 0 0 auto; color: var(--site-ink); font-size: 16px; font-weight: 700; line-height: 24px; white-space: nowrap; }
  .isp-recommend-page .isp-card__foot { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; margin-top: auto; padding-top: 8px; }
  .isp-recommend-page .isp-mark { margin: 0; color: #c4342d; font-size: 13px; font-weight: 700; line-height: 1.5; }
  [data-md-color-scheme="slate"] .isp-recommend-page .isp-mark { color: #ff7a72; }
  .isp-recommend-page .isp-card > .isp-code { align-self: flex-start; }
  .isp-recommend-page .isp-code { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; padding: 2px 8px; border-radius: 7px; background: color-mix(in srgb, var(--site-teal) 12%, var(--site-paper)); color: var(--site-ink); font-size: 12px; line-height: 1.4; }
  .isp-recommend-page .isp-code__label { font-weight: 650; }
  .isp-recommend-page .isp-code strong { color: var(--site-teal); font-weight: 700; }
  .isp-recommend-page .isp-code__none { color: var(--site-muted); font-weight: 650; }
  .isp-recommend-page .isp-code code { padding: 0; background: transparent; color: inherit; font-size: 12px; font-weight: 700; }
  .isp-recommend-page .isp-keep { white-space: nowrap; }
  .isp-recommend-page .isp-actions { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
  .isp-recommend-page .isp-actions__row { display: flex; flex-wrap: wrap; gap: 6px; }
  .isp-recommend-page .isp-actions a { display: inline-flex !important; align-items: center; justify-content: center; gap: 4px !important; min-height: 28px; margin: 0 !important; padding: 0 12px !important; border: 1px solid var(--site-line) !important; border-radius: 10px !important; background: transparent !important; color: var(--site-ink) !important; font-size: 12px !important; font-weight: 650 !important; line-height: 1.3; text-align: center; text-decoration: none !important; }
  .isp-recommend-page .isp-actions a svg { width: 14px; height: 14px; flex: none; }
  .isp-recommend-page .isp-actions a.isp-primary { border-color: var(--site-teal) !important; background: var(--site-teal) !important; color: #fff !important; }
  .isp-recommend-page .isp-actions a.isp-primary:hover { border-color: transparent !important; background: color-mix(in srgb, var(--site-teal) 78%, var(--site-navy-deep)) !important; color: #fff !important; }
  .isp-recommend-page .isp-actions a:not(.isp-primary):hover { border-color: var(--site-teal) !important; color: var(--site-teal) !important; }
  [data-md-color-scheme="slate"] .isp-recommend-page { --md-typeset-a-color: var(--site-teal); }
  [data-md-color-scheme="slate"] .isp-recommend-page .isp-actions a.isp-primary { color: var(--site-navy-deep) !important; }
  [data-md-color-scheme="slate"] .isp-recommend-page .isp-actions a.isp-primary:hover { color: #fff !important; }
  .isp-recommend-page a:focus-visible { outline: 2px solid var(--site-teal); outline-offset: 2px; }
  @media screen and (max-width: 40em) {
    .isp-recommend-page .isp-list { grid-template-columns: 1fr; }
    .isp-recommend-page .isp-price { white-space: normal; }
  }
</style>

<div class="isp-recommend-page">

<p class="isp-back"><a href="../">← 返回推荐资源</a></p>

<h1>住宅 IP 平台与厂商推荐</h1>

<p class="isp-lead">先区分成品住宅代理与需要自行部署的住宅 VPS，再比较地区、独享方式、带宽和计费。这里集中整理平台简介、优惠和购买入口，具体操作放在独立图文教程中。</p>

<nav class="isp-choices" aria-label="住宅 IP 推荐分区">
  <a class="isp-choice" href="#isp-platforms">买完即用 · 成品住宅代理</a>
  <a class="isp-choice" href="#isp-vps">自行部署 · 住宅 VPS</a>
</nav>

<p class="isp-choice-note">固定 IP、独享、ISP 归属和物理家宽是不同信息。检测网站的标签可用于参考，仍需结合实际出口、连接质量与使用需求判断；成品代理与住宅 VPS 的接入方式也不同。</p>

<h2 id="isp-platforms">住宅代理平台</h2>

<p class="isp-section-note">已有截图的平台已整理为独立教程；其余教程栏留空。带宽、流量、价格和优惠以下单页为准。</p>

<!-- 维护约定：非具体商品入口统一为“官网／注册入口”；已有图文教程统一为“图文教程”；视频按钮与官网入口放在同一行；无截图、未制作的教程留空，不建立占位文章。 -->

<div class="isp-list">

<article class="isp-card">
  <div class="isp-card__top">
    <div>
      <p class="isp-card__name">NodeMach</p>
      <p class="isp-card__alias">原 VIRCS</p>
    </div>
    <p class="isp-price">34.98美元/月起</p>
  </div>
  <p class="isp-mark">真正的美国家庭宽带住宅 IP</p>
  <p class="isp-code"><span class="isp-code__label">运营商（共享每日换、节点 D、专线隧道 B）：</span><strong>Verizon</strong></p>
  <p class="isp-card__tag">节点 A、B 与专线隧道 A 官网未标具体运营商。</p>
  <div class="isp-card__body">
    <p>高速代理：独享 50Mbps 起，<strong>不限流量</strong>，<span class="isp-keep">34.98美元/月起</span></p>
    <p>专线隧道：独享 300Mbps，流量包 100GB 起，59.98美元/月起</p>
  </div>
  <div class="isp-card__foot">
    <div class="isp-actions">
      <div class="isp-actions__row">
        <a class="isp-primary" href="https://www.nodemach.com/welcome?vcd=9467e966">官网／注册入口</a>
        <a href="../../tutorials/posts/Buy-Guide-Nodemach-ISP/">图文教程</a>
      </div>
    </div>
  </div>
</article>

<article class="isp-card">
  <div class="isp-card__top">
    <p class="isp-card__name">KiloProxy</p>
    <p class="isp-price">6.99美元／条／月起</p>
  </div>
  <p class="isp-mark">美国本土家庭宽带：Verizon、Comcast、AT&T、Wave</p>
  <div class="isp-card__body">
    <p>静态 ISP 独享，<strong>不限流量</strong>，带宽按地区和线路</p>
    <p><span class="isp-keep">6.99美元／条／月起</span>。大陆不能直连</p>
  </div>
  <div class="isp-card__foot">
    <p class="isp-code"><span class="isp-code__label">折扣码（9折）：</span><code>KJXVVIP9</code></p>
    <div class="isp-actions">
      <div class="isp-actions__row">
        <a class="isp-primary" href="https://www.kiloproxy.com/?inviteCode=WCDDF3EG">官网／注册入口</a>

--8<-- "includes/videos.md:kilo-isp"

      </div>
    </div>
  </div>
</article>

<article class="isp-card">
  <div class="isp-card__top">
    <p class="isp-card__name">Webshare</p>
    <p class="isp-price">13.86美元/年</p>
  </div>
  <p class="isp-card__tag">便宜。普通套餐年付 <span class="isp-keep">13.86美元/年</span>（1 个 IP、250GB）</p>
  <div class="isp-card__body">
    <p>带宽大，理论上不封顶；本站实测中转给力时能到 500Mbps 以上。更高档可开到不限流量，官网端口最高约 1Gbps</p>
  </div>
  <div class="isp-card__foot">
    <p class="isp-code"><span class="isp-code__label">折扣码（85折）：</span><code>TECHV15</code></p>
    <div class="isp-actions">
      <div class="isp-actions__row">
        <a class="isp-primary" href="https://www.webshare.io/?referral_code=apnsjeua21if">官网／注册入口</a>
        <a href="../../tutorials/posts/Buy-Guide-Webshare/">图文教程</a>

--8<-- "includes/videos.md:webshare-2026"

      </div>
    </div>
  </div>
</article>

<article class="isp-card">
  <div class="isp-card__top">
    <p class="isp-card__name">MIYAIP</p>
    <p class="isp-price">4美元/IP 起</p>
  </div>
  <div class="isp-card__body">
    <p>静态住宅，<strong>中转已经配好</strong>，买完导入就能用，不用自己再搭中转。</p>
  </div>
  <div class="isp-card__foot">
    <p class="isp-code"><span class="isp-code__label">折扣码（8.8折）：</span><code>V88D</code></p>
    <div class="isp-actions">
      <div class="isp-actions__row">
        <a class="isp-primary" href="https://www.miyaip.com/?invitecode=1049297">官网／注册入口</a>

--8<-- "includes/videos.md:MIYAIP-20260721"

      </div>
    </div>
  </div>
</article>

<article class="isp-card">
  <div class="isp-card__top">
    <p class="isp-card__name">985 Proxy</p>
  </div>
  <div class="isp-card__body">
    <p>运营商原生静态 ISP，适合长期固定出口；也有动态住宅，可以轮换 IP。</p>
  </div>
  <div class="isp-card__foot">
    <p class="isp-code"><span class="isp-code__label">折扣码：</span><code>XIAOV007</code></p>
    <div class="isp-actions">
      <div class="isp-actions__row">
        <a class="isp-primary" href="https://l1.985proxy.com/?TN1AZJ">官网／注册入口</a>
      </div>
    </div>
  </div>
</article>

<article class="isp-card">
  <div class="isp-card__top">
    <p class="isp-card__name">Kookeey</p>
    <p class="isp-price">约 10元/GB 起</p>
  </div>
  <p class="isp-card__tag">静态、动态、移动代理都有。</p>
  <div class="isp-card__body">
    <p>动态住宅约 10元/GB 起，移动代理走真实 4G／5G。</p>
  </div>
  <div class="isp-card__foot">
    <p class="isp-code"><span class="isp-code__label">折扣码：</span><span class="isp-code__none">暂无</span></p>
    <div class="isp-actions">
      <div class="isp-actions__row">
        <a class="isp-primary" href="https://www.kookeey.com/?aff=86916142">官网／注册入口</a>
      </div>
    </div>
  </div>
</article>

</div>

<h2 id="isp-vps">住宅 VPS 厂商</h2>

<p class="isp-section-note">住宅 VPS 提供服务器，需要自行部署代理或节点；与购买后直接获取地址、端口、账号、密码的成品代理不同。需中转时，尽量选择同国家或地区的入口服务器，并测试实际连接效果。</p>

<div class="isp-list">

<article class="isp-card">
  <div class="isp-card__top">
    <div>
      <p class="isp-card__name">丽萨主机</p>
      <p class="isp-card__alias">LisaHost</p>
    </div>
  </div>
  <p class="isp-card__tag">住宅／双 ISP 类 VPS，适合希望自行搭建代理的用户。</p>
  <div class="isp-card__body">
    <p>按具体套餐核对机房和 IP 类型。</p>
    <p>CPU、内存、带宽和流量依套餐；需要自行维护服务。</p>
  </div>
  <div class="isp-card__foot">
    <p class="isp-code"><span class="isp-code__label">折扣码：</span><span class="isp-code__none">暂无</span></p>
    <div class="isp-actions">
      <div class="isp-actions__row">
        <a class="isp-primary" href="https://lisahost.com/aff.php?aff=10639">官网／注册入口</a>

--8<-- "includes/videos.md:Multi-EasyGost"

      </div>
    </div>
  </div>
</article>

<article class="isp-card">
  <div class="isp-card__top">
    <p class="isp-card__name">Panstar</p>
  </div>
  <p class="isp-card__tag">住宅／双 ISP 类 VPS，可配合入口 VPS 自建固定出口。</p>
  <div class="isp-card__body">
    <p>原推荐为美国住宅 VPS；其他地区以当前产品列表为准。</p>
    <p>带宽与流量依套餐；需自行部署代理。</p>
  </div>
  <div class="isp-card__foot">
    <div class="isp-actions">
      <div class="isp-actions__row">
        <a class="isp-primary" href="https://panstar.ai/servers?regionId=6&productId=30&planId=480&cycle=12&aff=DCAD1VCH">直达此套餐</a>
        <a href="https://panstar.ai/activities?aff=DCAD1VCH">官方优惠活动</a>

--8<-- "includes/videos.md:Multi-EasyGost"

      </div>
    </div>
  </div>
</article>

</div>

<p class="isp-follow">入口服务器可参考 <a href="../1-vps/">VPS 推荐表</a>。双 ISP VPS 的搭建演示在丽萨主机和 Panstar 的卡片里。</p>

</div>
