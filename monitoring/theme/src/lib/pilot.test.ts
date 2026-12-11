import {describe,it,expect} from 'vitest'
import {asServer,pilotConfig,type PilotNode} from './pilot'
import {latestAttempt} from '../components/BenchmarkSection'
import {serverToNode} from './cfsmAdapter'
import {verifiedRouteLabel,ROUTE_AUDITS} from './routeAudit'
import {narrow,NO_FILTERS} from './filter'

const source:PilotNode={id:'jtti-hk',name:'JTTI',provider:'JTTI',region:'香港',bandwidth_mbps:200,
  advertised_route:'中国优化线路',purchase_url:'https://example.com/buy',updated_at:Math.floor(Date.now()/1000),online:true,
  monthly_budget_bytes:200e9,budget:null,benchmarks:[],metrics:{os:'Ubuntu 24.04',cpu_percent:12,cpu_cores:2,
    memory_used_bytes:512*1048576,memory_total_bytes:2048*1048576,disk_used_bytes:3*1024**3,disk_total_bytes:40*1024**3,
    uptime_seconds:3600,rx_bps:1234,tx_bps:5678,month_rx_bytes:10000,month_tx_bytes:20000}}

describe('KJXV public metrics → original Glyphscape theme',()=>{
  it('groups all eight packages by line type while retaining merchant search and regional filtering',()=>{
    const packages=[
      {id:'jtti-hk',provider:'JTTI',region:'香港',advertised_route:'中国优化线路'},
      {id:'bwg-us',provider:'BandwagonHost',region:'美国',advertised_route:'三网精品线路'},
      {id:'panstar-de',provider:'Panstar',region:'德国',advertised_route:'三网9929'},
      {id:'panstar-sg',provider:'Panstar',region:'新加坡',advertised_route:'普通线路'},
      {id:'panstar-us',provider:'Panstar',region:'美国',advertised_route:'三网精品线路'},
      {id:'panstar-hk',provider:'Panstar',region:'香港',advertised_route:'精品线路',bandwidth_mbps:100,monthly_budget_bytes:512e9},
      {id:'vmiss-hk',provider:'Vmiss',region:'香港',advertised_route:'普通线路-BGP',bandwidth_mbps:100,monthly_budget_bytes:300e9},
      {id:'racknerd-us',provider:'RackNerd',region:'美国',advertised_route:'普通线路',bandwidth_mbps:1000,monthly_budget_bytes:3000e9},
    ]
    const nodes=packages.map((p,i)=>serverToNode(asServer({...source,...p,name:p.id},i),pilotConfig))
    const all=narrow(nodes,NO_FILTERS)
    expect(all.groups).toEqual(['精品线路','优化线路','普通线路'])
    expect(all.shown.map(n=>n.id)).toEqual(['bwg-us','panstar-de','panstar-us','panstar-hk','jtti-hk','panstar-sg','vmiss-hk','racknerd-us'])
    expect(narrow(nodes,{...NO_FILTERS,group:'精品线路'}).shown).toHaveLength(4)
    expect(narrow(nodes,{...NO_FILTERS,group:'优化线路'}).shown.map(n=>n.id)).toEqual(['jtti-hk'])
    expect(narrow(nodes,{...NO_FILTERS,group:'普通线路'}).shown.map(n=>n.id)).toEqual(['panstar-sg','vmiss-hk','racknerd-us'])
    expect(narrow(nodes,{...NO_FILTERS,group:'精品线路',region:'US'}).shown).toHaveLength(2)
    expect(narrow(nodes,{...NO_FILTERS,query:'BandwagonHost'}).shown.map(n=>n.id)).toEqual(['bwg-us'])
    expect(nodes[1].cfsmServer._reference?.provider).toBe('BandwagonHost')
    expect(nodes[5].cfsmServer._reference?.monthly_budget_bytes).toBe(512e9)
    expect(nodes[6].cfsmServer._reference?.monthly_budget_bytes).toBe(300e9)
    expect(nodes[7].cfsmServer._reference?.monthly_budget_bytes).toBe(3000e9)
  })
  it('leaves an unspecified package category pending without inferring one from audited routes',()=>{
    const n=serverToNode(asServer({...source,id:'bwg-us',advertised_route:''}),pilotConfig)
    expect(n.group).toBe('待分类')
    expect(n.cfsmServer.route_ct).toBe('CN2')
  })
  it.each([['香港','HK'],['美国','US'],['德国','DE'],['新加坡','SG']])('maps %s to the correct flag, region filter and globe marker', (region,code)=>{
    expect(serverToNode(asServer({...source,region}),pilotConfig).country).toBe(code)
  })
  it('preserves byte units and VPS directions without confusing them with test speed',()=>{
    const n=serverToNode(asServer(source),pilotConfig)
    expect(n.metrics?.mem_used).toBe(source.metrics?.memory_used_bytes)
    expect(n.metrics?.net_rx).toBe(1234)
    expect(n.metrics?.net_tx).toBe(5678)
    expect(n.country).toBe('HK')
    expect(n.priced).toBe(false)
  })
  it('keeps unmeasured probes hidden instead of inventing zero latency',()=>{
    const s=asServer(source)
    expect(s.ping_ct).toBe(false)
    expect(s.ping_cu).toBe(false)
    expect(s.ping_cm).toBe(false)
    expect(s.ping_bd).toBe(false)
  })
  it('ages an old heartbeat into offline state',()=>{
    const n=serverToNode(asServer({...source,updated_at:Math.floor(Date.now()/1000)-181,online:false}),pilotConfig)
    expect(n.online).toBe(false)
    expect(n.metrics?.mem_used).toBe(source.metrics?.memory_used_bytes)
  })
  it('shows bandwidth explicitly without inferring routes from the package name',()=>{
    const s=asServer(source)
    expect(s.tags).toBe('带宽：200 Mbps')
    expect(s.route_ct).toBe('')
    expect(verifiedRouteLabel(undefined)).toBe('')
    expect(verifiedRouteLabel({...ROUTE_AUDITS['bwg-us'].cu!,status:'inconclusive'})).toBe('')
    const specific=asServer({...source,id:'bwg-us'})
    expect(specific.route_ct).toBe('CN2')
    expect(specific.route_cu).toBe('9929')
    expect(specific.route_cm).toBe('9929 跨网')
  })
  it('does not use stale probe data as current latency',()=>{
    const s=asServer({...source,probes:{ct:{status:'ok',rtt_ms:34,loss_percent:0,measured_at:Math.floor(Date.now()/1000)-181,host:'202.96.209.133',city:'上海',name:'电信',sent:3,received:3,method:'icmp_ipv4'}}})
    expect(s.ping_ct).toBe(false)
  })
  it('keeps a recent failed speed attempt ahead of older successful results',()=>{
    const sample={id:'one',operator:'ct' as const,city:'上海',target:'test',measured_at:1,period:'peak' as const,status:'ok',download_mbps:80,upload_mbps:30,note:''}
    const latest={...sample,id:'two',measured_at:2,status:'failed',download_mbps:null,upload_mbps:null}
    expect(latestAttempt([sample,latest],'ct','peak')?.status).toBe('failed')
    expect(latestAttempt([sample,latest],'ct','day')).toBeUndefined()
  })
})
