import {afterEach,describe,expect,it,vi} from 'vitest'
import {fetchAllServers} from './pilotApi'
import {serverToNode} from './cfsmAdapter'
import {pilotConfig} from './pilot'

afterEach(()=>vi.unstubAllGlobals())

describe('live status freshness',()=>{
  it('does not reuse an HTTP-cached heartbeat that would falsely mark a reporting VPS offline',async()=>{
    const now=Math.floor(Date.now()/1000)
    const status=(updated_at:number)=>({nodes:[{id:'cache-regression',name:'VPS',provider:'Test',region:'美国',bandwidth_mbps:500,
      advertised_route:'',purchase_url:'',updated_at,online:true,monthly_budget_bytes:200e9,budget:null,benchmarks:[],metrics:null}]})
    // Reproduce a browser holding the API response for four hours. The server
    // has a fresh heartbeat, while a default cached request gets the old one.
    vi.stubGlobal('fetch',vi.fn(async(_url:string,options?:RequestInit)=>new Response(
      JSON.stringify(status(options?.cache==='no-store'?now:now-660)),
      {status:200,headers:{'Content-Type':'application/json','Cache-Control':'public, max-age=14400'}},
    )))
    const {servers}=await fetchAllServers(false)
    const node=serverToNode(servers[0],pilotConfig)
    expect(node.online).toBe(true)
    expect(node.last_seen).toBe(now)
  })
})
