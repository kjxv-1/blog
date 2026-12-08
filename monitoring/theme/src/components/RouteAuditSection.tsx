import type {RouteAudits} from '@/lib/routeAudit'

const TIME=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
export function RouteAuditSection({audits}:{audits:RouteAudits}) {
  return <section className="min-w-0 space-y-3 border-t pt-5" aria-label="线路核验依据">
    <h3 className="font-medium">线路核验 · 回程</h3>
    <p className="text-xs leading-relaxed text-muted-foreground">卡片只标注测试支持的具体回程骨干。范围为 VPS → 指定国内测试点；去程尚未核验，其他地区或测试时间的路径可能不同。</p>
    <div className="grid gap-3 md:grid-cols-3">
      {(['ct','cu','cm'] as const).map(key=>{
        const audit=audits[key]
        if(!audit)return null
        return <div key={key} className="min-w-0 rounded-lg border p-3 text-xs leading-relaxed">
          <div className="flex items-baseline justify-between gap-2">
            <span>{{ct:'电信',cu:'联通',cm:'移动'}[key]}</span>
            <strong className="font-medium">{audit.status==='confirmed'?audit.label:'待核验'}</strong>
          </div>
          <p className="mt-2 text-muted-foreground">{TIME.format(new Date(audit.measured_at*1000))}（北京时间）<br/>{audit.city} · {audit.target}<br/>NextTrace v1.7.7 · {audit.protocols.join(' / ')}</p>
          <p className="mt-2 break-words">{audit.note}</p>
          <details className="mt-2">
            <summary className="cursor-pointer text-muted-foreground">查看已观测依据</summary>
            <p className="mt-1 break-words">{audit.observed_asns.join(' · ')}</p>
            {audit.evidence.map(value=><p key={value} className="mt-1 break-words text-muted-foreground">{value}</p>)}
          </details>
        </div>
      })}
    </div>
  </section>
}
