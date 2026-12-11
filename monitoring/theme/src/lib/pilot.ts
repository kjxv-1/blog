/** KJXV public data adapter. Contains no SSH or proxy credentials. */
import type { Server, SiteConfig } from '@/types/cfsm'
import {ROUTE_AUDITS,verifiedRouteLabel,type RouteAudits} from './routeAudit'
import {lineCategory} from './lineCategory'
export type ProbeKey='ct'|'cu'|'cm'|'bd'
export interface PilotProbe {
  status:'ok'|'timeout'|'error';rtt_ms:number|null;loss_percent:number|null;
  measured_at:number;method:'icmp_ipv4';host:string;city:string;name:string;sent:number;received:number;
}
export type PilotProbes=Partial<Record<ProbeKey,PilotProbe>>
export interface ProbeHistoryPoint {
  at:number;ct:number|null|false;cu:number|null|false;cm:number|null|false;bd:number|null|false;
  loss:Record<ProbeKey,number|null|false>;
}
export interface ReferenceSample {
  id:string; operator:'ct'|'cu'|'cm'; city:string; target:string; measured_at:number;
  period:'day'|'peak'|'manual'; status:string; download_mbps:number|null; upload_mbps:number|null; note:string;
  download_samples?:number; upload_samples?:number;
}
export interface PilotNode {
  id:string; name:string; provider:string; region:string; bandwidth_mbps:number;
  advertised_route:string; purchase_url:string; updated_at:number|null; online:boolean;
  monthly_budget_bytes:number; metrics:(Record<string,unknown>&{os:string})|null;
  probes?:PilotProbes;probe_history?:ProbeHistoryPoint[];
  route_checks?:RouteAudits;
  budget:{used_bytes:number;speed_enabled:boolean;status:string}|null; benchmarks:ReferenceSample[];
}
const REGION_CODES:Record<string,string>={'香港':'HK','美国':'US','德国':'DE','新加坡':'SG'}
export const pilotConfig:SiteConfig = {
  version:'KJXV pilot 1.0',is_public:true,authorization:false,turnstile_enabled:false,
  turnstile_site_key:'',verified:true,turnstile_verified:null,frontend_ws_timeout_minutes:0,
  long_history_points:300,site_title:'小V Servers',default_language:'zh-CN',custom_bd_name:'Cloudflare',
  theme_options:{show_price:false,show_cost:false,live_rates:false,show_summary:true,show_globe:true,
    pond:true,scene:'pond',empty_ping_mode:'placeholder',
    footer:'运行状态每分钟更新 · 延迟为 VPS 到固定测试点的往返值'},
}
export function metricFields(m:PilotNode['metrics']):Partial<Server> {
  const n=(key:string)=>{const value=Number(m?.[key]??0);return Number.isFinite(value)?value:0}
  return {
    cpu:n('cpu_percent'),load_avg:['load1','load5','load15'].map(n).join(' '),
    ram_total:n('memory_total_bytes')/1048576,ram_used:n('memory_used_bytes')/1048576,
    swap_total:n('swap_total_bytes')/1048576,swap_used:n('swap_used_bytes')/1048576,
    disk_total:n('disk_total_bytes')/1048576,disk_used:n('disk_used_bytes')/1048576,
    net_in_speed:n('rx_bps'),net_out_speed:n('tx_bps'),net_rx:n('network_rx_total_bytes'),net_tx:n('network_tx_total_bytes'),
    net_rx_monthly:n('month_rx_bytes'),net_tx_monthly:n('month_tx_bytes'),
    tcp_conn:n('tcp_connections'),udp_conn:n('udp_connections'),processes:n('processes'),
    cpu_cores:n('cpu_cores'),cpu_info:String(m?.cpu_model||''),os:String(m?.os||''),
    arch:String(m?.arch||''),kernel_version:String(m?.kernel||''),
    boot_time:String(Math.floor(Date.now()/1000-n('uptime_seconds'))),
  }
}
export function probeFields(probes:PilotProbes|undefined,at=Date.now()/1000):Partial<Server> {
  const result:Partial<Server>={}
  for(const key of ['ct','cu','cm','bd'] as const) {
    const probe=probes?.[key]
    const valid=probe&&probe.status!=='error'&&at-probe.measured_at<180
    result[`ping_${key}`]=valid?probe.rtt_ms:false
    result[`loss_${key}`]=valid?probe.loss_percent:false
  }
  return result
}
export function asServer(node:PilotNode,index=0):Server {
  const audits=ROUTE_AUDITS[node.id]||{}
  return {
    ...metricFields(node.metrics),id:node.id,name:node.name,server_group:lineCategory(node.advertised_route),
    tags:`带宽：${node.bandwidth_mbps>=1000?node.bandwidth_mbps/1000+' Gbps':node.bandwidth_mbps+' Mbps'}`,
    price:'',billing_cycle:'',auto_renewal:'0',currency:'CNY',expire_date:'',traffic_limit:'',traffic_calc_type:'total',reset_day:1,
    report_interval:60,is_hidden:'0',sort_order:index,...probeFields(node.probes),
    route_ct:verifiedRouteLabel(audits.ct),route_cu:verifiedRouteLabel(audits.cu),route_cm:verifiedRouteLabel(audits.cm),
    ping:node.probe_history?.map(p=>({ts:p.at*1000,ct:p.ct,cu:p.cu,cm:p.cm,bd:p.bd})),
    loss:node.probe_history?.map(p=>({ts:p.at*1000,...p.loss})),
    region:REGION_CODES[node.region]||'',ip_v4:'1',ip_v6:'0',gpu_info:[],
    last_updated:(node.updated_at||0)*1000,timestamp:(node.updated_at||0)*1000,is_online:node.online,
    sysConfig:{show_tf:true,show_expire:false,show_price:false},_reference:{...node,route_checks:audits},
  } as Server
}
