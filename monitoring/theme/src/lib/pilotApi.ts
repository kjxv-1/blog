/** Read-only API adapter: use KJXV data with the original Glyphscape UI. */
import type {GlyphscapeThemeOptions,HistoryMetricRow,Server,ServersResponse,SiteConfig} from '@/types/cfsm'
import {getApiBases} from './cfsmConfig'
import type {HttpResponse,RequestOptions} from './cfsmHttp'
import {asServer,metricFields,probeFields,pilotConfig,type PilotNode,type PilotProbes} from './pilot'
export const ALLOWED_HISTORY_HOURS=[0.167,0.5,1,6,12,24] as const
export type AllowedHours=(typeof ALLOWED_HISTORY_HOURS)[number]
export const isAllowedHours=(val:number):val is AllowedHours=>(ALLOWED_HISTORY_HOURS as readonly number[]).includes(val)
export interface SiteConfigEntry {baseUrl:string;config:SiteConfig|null;error?:string;status:number}
export function resetSiteConfigCache() {}
export async function loadSiteConfigsOnce(_options:RequestOptions={}):Promise<SiteConfigEntry[]> {
  return [{baseUrl:getApiBases()[0],config:pilotConfig,status:200}]
}
export async function verifyTurnstileToken(_token:string,_options:RequestOptions={}):Promise<SiteConfigEntry[]> {return loadSiteConfigsOnce()}
async function get<T>(baseUrl:string,path:string):Promise<HttpResponse<T>> {
  try {
    const response=await fetch(baseUrl+path,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(15000)})
    if(!response.ok)return {baseUrl,status:response.status,error:'监控服务暂时无法连接'}
    return {baseUrl,status:response.status,data:await response.json()}
  }catch(_){return {baseUrl,status:0,error:'监控数据更新失败，请稍后重试'}}
}
export interface AggregatedServersResult {
  perBase:Array<{baseUrl:string;data:ServersResponse|null;error?:string;status:number;corsError?:boolean}>;servers:Server[];
}
export async function fetchAllServers(_turnstileEnabled:boolean,_options:RequestOptions={}):Promise<AggregatedServersResult> {
  const base=getApiBases()[0],result=await get<{nodes:PilotNode[]}>(base,'/api/status')
  const servers=(result.data?.nodes||[]).map((node,index)=>({...asServer(node,index),_apiBase:base}))
  return {servers,perBase:[{baseUrl:base,status:result.status,error:result.error,data:result.data?{servers} as ServersResponse:null}]}
}
export async function fetchServerDetail(id:string,baseUrl:string,_turnstileEnabled:boolean,_options:RequestOptions={}):Promise<HttpResponse<Server>> {
  const result=await get<{nodes:PilotNode[]}>(baseUrl,'/api/status'),node=result.data?.nodes.find(n=>n.id===id)
  return {...result,data:node?asServer(node):undefined}
}
export async function fetchServerHistory(id:string,hours:number,baseUrl:string,_turnstileEnabled:boolean,_options:RequestOptions={}):Promise<HttpResponse<HistoryMetricRow[]>> {
  if(!isAllowedHours(hours))throw new Error('Invalid history hours')
  const result=await get<{samples:(Record<string,unknown>&{at:number;os:string;probes?:PilotProbes})[]}>(baseUrl,`/api/history/${encodeURIComponent(id)}`)
  const cutoff=Date.now()/1000-hours*3600
  return {...result,data:result.data?.samples.filter(r=>r.at>=cutoff).map(r=>({...metricFields(r),...probeFields(r.probes,r.at),timestamp:r.at*1000}))}
}
export async function saveThemeOptions(_options:GlyphscapeThemeOptions,_turnstileEnabled:boolean,_baseUrl?:string,_requestOptions:RequestOptions={}):Promise<HttpResponse<{success:true;theme_options:GlyphscapeThemeOptions;message:string}>> {
  return {baseUrl:getApiBases()[0],status:403,error:'显示偏好仅保存在当前浏览器'}
}
