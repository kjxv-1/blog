import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  DiskIoMetrics,
  GpuItem,
  LatencyWindowPoint,
  Server,
  SiteConfig,
  SysConfig
} from '@/types/cfsm'
import type { SiteConfigEntry } from './pilotApi'
import { fetchAllServers } from './pilotApi'
import { serverToNode } from './cfsmAdapter'
import { tk } from './i18n'
import type { RouteEntry } from './routeType'
import type { UnlockInfo } from './unlock'

export type Metrics = {
  uptime: number
  cpu: number
  load: [number, number, number]
  mem_total: number
  mem_used: number
  swap_total: number
  swap_used: number
  disk_total: number
  disk_used: number
  net_rx: number
  net_tx: number
  total_rx: number
  total_tx: number
  month_rx: number
  month_tx: number
  tcp: number
  udp: number
  procs: number
}

export type Node = {
  id: string
  rawId: string
  apiBase: string
  siteName?: string
  name: string
  sort: number
  public: boolean
  online: boolean
  /** ISO 3166-1 alpha-2 upper-case, or empty. */
  country: string
  group?: string
  public_remark?: string
  tagsList: string[]
  last_seen: number
  last_seen_ago?: number | null
  metrics: Metrics | null
  os: string
  kernel: string
  arch: string
  virt: string
  cpu_name: string
  cpu_cores: number
  mem_total: number
  swap_total: number
  disk_total: number
  agent_version: string
  price: number
  /** A price was set: free (`price` 0) when the hub stores `-1` or `0`, false when it stores none and shows no price. */
  priced: boolean
  currency: string
  billing_cycle: string
  expires_at: string | null
  expires_in?: number | null
  traffic_limit: number
  traffic_mode: string
  traffic_reset_day: number
  total_rx: number
  total_tx: number
  month_rx: number
  month_tx: number
  month_used?: number
  month_start: string
  day_rx: number
  day_tx: number
  ipv4Ok: boolean
  ipv6Ok: boolean
  diskIo?: DiskIoMetrics
  gpuItems: GpuItem[]
  cfsmServer: Server
  cfsmPing?: LatencyWindowPoint[]
  cfsmLoss?: LatencyWindowPoint[]
  routes: RouteEntry[]
  /** Streaming / AI unlock checks (Sa3ura hub fork); null when the hub sent none. */
  unlock: UnlockInfo | null
  siteConfig?: Partial<SiteConfig> | null
  sysConfig?: SysConfig
  hostname?: string
  ip?: string
  remark?: string
}

/** Every group in use, in the order of the first node carrying it. */
export function groupsOf(nodes: Pick<Node, 'group'>[]): string[] {
  return [...new Set(nodes.map((n) => n.group ?? '').filter(Boolean))]
}

export const SPEED_WINDOW = 10 * 60_000
type Speeds = Map<string, { rx: number; tx: number }>
export const speedHistory: { at: number; speeds: Speeds }[] = []

function trimSpeeds(now: number) {
  while (speedHistory.length && speedHistory[0].at < now - SPEED_WINDOW) speedHistory.shift()
}

export function sample(nodes: Node[], at = Date.now()) {
  const speeds: Speeds = new Map()
  for (const n of nodes) {
    if (n.online && n.metrics) speeds.set(n.id, { rx: n.metrics.net_rx, tx: n.metrics.net_tx })
  }
  speedHistory.push({ at, speeds })
  trimSpeeds(at)
}

/** The throughput line of the nodes `ids`: their sum in each entry kept, with its time. */
export function throughput(ids: Iterable<string>): { at: number; rx: number; tx: number }[] {
  const wanted = [...ids]
  return speedHistory.map(({ at, speeds }) => {
    const total = { at, rx: 0, tx: 0 }
    for (const id of wanted) {
      const speed = speeds.get(id)
      if (speed) {
        total.rx += speed.rx
        total.tx += speed.tx
      }
    }
    return total
  })
}

/**
 * One node's own throughput line: only the entries that sampled it (online with
 * metrics), so an offline stretch reads as a gap rather than a drop to zero.
 */
export function nodeThroughput(id: string): { at: number; rx: number; tx: number }[] {
  const out: { at: number; rx: number; tx: number }[] = []
  for (const { at, speeds } of speedHistory) {
    const speed = speeds.get(id)
    if (speed) out.push({ at, rx: speed.rx, tx: speed.tx })
  }
  return out
}

/** Gap (ms) between two samples past which a throughput line breaks instead of bridging. */
export const SPEED_GAP = 150_000
const GRAIN = 10_000

/**
 * Averages a throughput line into 10 s bins, so a 1 s WS feed and a slow agent
 * draw at the same density. Isolated samples (a gap on both sides) pass through.
 */
export function evenGrain(history: { at: number; rx: number; tx: number }[]) {
  const out: { at: number; rx: number; tx: number }[] = []
  let bin: { key: number; at: number; rx: number; tx: number; n: number } | null = null
  const flush = () => {
    if (bin) out.push({ at: bin.at / bin.n, rx: bin.rx / bin.n, tx: bin.tx / bin.n })
    bin = null
  }
  for (let i = 0; i < history.length; i++) {
    const s = history[i]
    const next = history[i + 1]
    const prev = history[i - 1]
    const coarse = (!prev || s.at - prev.at > SPEED_GAP) && (!next || next.at - s.at > SPEED_GAP)
    if (coarse) {
      flush()
      out.push(s)
      continue
    }
    const key = Math.floor(s.at / GRAIN)
    if (bin && bin.key !== key) flush()
    bin ??= { key, at: 0, rx: 0, tx: 0, n: 0 }
    bin.at += s.at
    bin.rx += s.rx
    bin.tx += s.tx
    bin.n++
  }
  flush()
  return out
}

function same(a: unknown, b: unknown, depth = 2): boolean {
  if (Object.is(a, b)) return true
  if (!depth || typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const keys = Object.keys(a)
  if (keys.length !== Object.keys(b).length) return false
  return keys.every((k) => same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], depth - 1))
}

export function reuseNodes(previous: Map<string, Node>, next: Node[]): Node[] {
  return next.map((node) => {
    const old = previous.get(node.id)
    return old && same(old, node) ? old : node
  })
}

export interface UseCfsmNodesParams {
  ready: boolean
  sites: SiteConfigEntry[]
  primaryConfig: SiteConfig | null
  openNodeId: string | null
  wsPausedByTimeout: boolean
  onAuthError: (baseUrl: string) => void
  onTurnstileError: (baseUrl: string) => void
  onWsTimeout: () => void
  /** The UI language: nodes carry carrier names in it (route labels), so a switch re-maps them. */
  lang?: string
}

/** Poll published readings only. Opening this page never starts a speed test. */
export function useCfsmNodes({ready, primaryConfig, lang}: UseCfsmNodesParams) {
  const [nodes,setNodes] = useState<Node[] | null>(null)
  const [error,setError] = useState<string | null>(null)
  const previous = useRef<Map<string,Node>>(new Map())
  const busy = useRef(false)
  const alive = useRef(true)
  const reloadNow = useCallback(async () => {
    if (!ready || busy.current) return
    busy.current = true
    try {
      const {servers,perBase} = await fetchAllServers(false)
      if (!alive.current) return
      if (!servers.length && perBase.some(r=>r.error)) {
        setError(tk('监控数据更新失败，请稍后重试'))
        setNodes(old=>old?.map(n=>({...n,online:Date.now()/1000-n.last_seen<180})) || null)
        return
      }
      const next = reuseNodes(previous.current,servers.map(s=>serverToNode(s,primaryConfig,primaryConfig?.site_title)))
      previous.current = new Map(next.map(n=>[n.id,n]))
      sample(next)
      setNodes(next)
      setError(null)
    } finally {busy.current=false}
  },[ready,primaryConfig,lang])
  useEffect(()=>{
    alive.current=true
    void reloadNow()
    const refresh=()=>{if(!document.hidden)void reloadNow()}
    const timer=setInterval(refresh,60000)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{alive.current=false;clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}
  },[reloadNow])
  return {nodes,error,wsConnected:false,resumeWs:reloadNow,reloadNow}
}
