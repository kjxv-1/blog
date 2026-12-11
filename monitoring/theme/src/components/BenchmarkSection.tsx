import type {PilotNode,ReferenceSample} from '@/lib/pilot'

const CARRIERS={ct:'电信',cu:'联通',cm:'移动'} as const
const CLOCK=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
const time=(at:number)=>CLOCK.format(new Date(at*1000))
const speed=(value:number|null)=>typeof value==='number'&&Number.isFinite(value)?`${value.toFixed(1)} Mbps`:'—'
const valid=(sample:ReferenceSample)=>['ok','short_sample'].includes(sample.status)
export function latestAttempt(samples:ReferenceSample[],operator:string,period:string) {
  return samples.filter(s=>s.operator===operator&&s.period===period).sort((a,b)=>b.measured_at-a.measured_at)[0]
}
function Reading({sample}:{sample:ReferenceSample|undefined}) {
  if(!sample)return <span className="text-muted-foreground">待测</span>
  return <div className="space-y-1">
    {valid(sample)?<>
      <div className="tnum whitespace-nowrap">↓ {speed(sample.download_mbps)}</div>
      <div className="tnum whitespace-nowrap text-muted-foreground">↑ {speed(sample.upload_mbps)}</div>
      {sample.status==='short_sample'&&<div className="text-[11px] text-warn">短时样本</div>}
    </>:<div className="text-muted-foreground">{sample.status==='budget_exhausted'?'预算暂停':'测试未完成'}</div>}
    <div className="text-[11px] text-muted-foreground">有效样本：下载 {sample.download_samples ?? '—'} 次／上传 {sample.upload_samples ?? '—'} 次</div>
    <div className="tnum text-[11px] text-muted-foreground">{time(sample.measured_at)}</div>
    <div className="text-[11px] text-muted-foreground">{sample.city} · {sample.target}</div>
  </div>
}
export function BenchmarkSection({node}:{node:PilotNode}) {
  const records=[...node.benchmarks].sort((a,b)=>b.measured_at-a.measured_at)
  return <section className="min-w-0 space-y-3 border-t pt-5" aria-label="定时测速参考">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h3 className="font-medium">每周测速（仅供参考）</h3>
      <span className="text-xs text-muted-foreground">北京时间 · 同一节点三次有效结果取中位数</span>
    </div>
    <p className="text-xs leading-relaxed text-muted-foreground">国内用户方向：↓ 下载、↑ 上传。由 VPS 连接国内固定测量点，独立于探针延迟，也不等同于代理协议或家庭宽带速度。</p>
    <p className="text-xs leading-relaxed text-muted-foreground">测试条件：IPv4 直连、单连接 HTTPS，不经过代理；电信、联通、移动分别使用固定测速点，白天与晚高峰分开统计。每方向连续测试三次并取中位数；有效样本不足三次显示“测试未完成”。</p>
    <p className="text-xs leading-relaxed text-muted-foreground">以下测试数据仅供参考。实际体验受本地网络环境、测速节点服务器、测试时间段、网络路由及拥塞等多种因素影响，不代表所有用户的实际速度或套餐峰值带宽。</p>
    {!node.budget?.speed_enabled&&<p className="rounded-lg bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">
      {node.budget?.status==='budget_exhausted'?'本月测速预算已到暂停阈值。':'测速尚未启用：固定测速点仍待通过连接与上传验证，暂未产生有效测速数据。'}
    </p>}
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-left text-xs">
        <thead className="border-b bg-secondary/40 text-muted-foreground"><tr>
          <th className="px-3 py-3 font-normal">运营商</th>
          <th className="px-3 py-3 font-normal">白天下载／上传（参考）</th>
          <th className="px-3 py-3 font-normal">晚高峰下载／上传（参考）</th>
        </tr></thead>
        <tbody>{Object.entries(CARRIERS).map(([operator,label])=><tr key={operator} className="border-b last:border-b-0">
          <th className="whitespace-nowrap px-3 py-3 align-top font-normal">{label}</th>
          <td className="px-3 py-3 align-top"><Reading sample={latestAttempt(records,operator,'day')}/></td>
          <td className="px-3 py-3 align-top"><Reading sample={latestAttempt(records,operator,'peak')}/></td>
        </tr>)}</tbody>
      </table>
    </div>
    <p className="text-[11px] text-muted-foreground">计划：每周日 14:10–14:25、21:10–21:25；每次每方向最多 100 MB／12 秒。月预算 {(node.monthly_budget_bytes/1e9).toFixed(0)} GB，保守记账 {((node.budget?.used_bytes||0)/1e9).toFixed(2)} GB。短于 3 秒的测试会标注“短时样本”。</p>
    <details className="rounded-lg border px-3 py-2 text-xs">
      <summary className="cursor-pointer text-muted-foreground">历史测速记录 · {records.length} 条</summary>
      <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
        {records.length?records.slice(0,40).map(s=><p key={s.id} className="border-t pt-2 leading-relaxed">
          {time(s.measured_at)} · {CARRIERS[s.operator]} · {s.period==='peak'?'晚高峰':s.period==='day'?'白天':'手动'} · {valid(s)?'完成':'未完成'}<br/>
          下载（参考）{valid(s)?speed(s.download_mbps):'—'} · 上传（参考）{valid(s)?speed(s.upload_mbps):'—'}<br/>
          <span className="text-muted-foreground">{s.city} {s.target} · {s.note}</span>
        </p>):<p className="text-muted-foreground">暂无测速记录。</p>}
      </div>
    </details>
  </section>
}
