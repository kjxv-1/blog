import records from './route-audits.json'

export type CarrierKey='ct'|'cu'|'cm'
export interface RouteAudit {
  status:'confirmed'|'inconclusive';label:string;direction:'return';measured_at:number;
  target:string;city:string;protocols:string[];observed_asns:string[];evidence:string[];note:string;
}
export type RouteAudits=Partial<Record<CarrierKey,RouteAudit>>
export const ROUTE_AUDITS=records as Record<string,RouteAudits>
export function verifiedRouteLabel(audit:RouteAudit|undefined):string {
  return audit?.status==='confirmed'?audit.label:''
}
