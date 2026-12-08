const ORIGINS = new Set(['https://kjxv.net', 'https://www.kjxv.net', 'http://127.0.0.1:8000', 'http://localhost:8000']);
const MAX_BODY = 32768;
const METRIC_KEYS = ['cpu_percent', 'memory_used_bytes', 'memory_total_bytes', 'disk_used_bytes', 'disk_total_bytes', 'uptime_seconds', 'rx_bps', 'tx_bps', 'cpu_cores'];
const OPTIONAL_METRICS = ['load1','load5','load15','swap_total_bytes','swap_used_bytes','network_rx_total_bytes','network_tx_total_bytes','month_rx_bytes','month_tx_bytes','traffic_since','tcp_connections','udp_connections','processes'];

export function normalizeProbes(raw, now) {
  const result = {};
  for (const key of ['ct','cu','cm','bd']) {
    const value = raw?.[key];
    if (!value || !['ok','timeout','error'].includes(value.status) || value.method !== 'icmp_ipv4' || !Number.isFinite(value.measured_at) || value.measured_at > now + 300 || value.measured_at < now - 3600) continue;
    const rtt = typeof value.rtt_ms === 'number' && Number.isFinite(value.rtt_ms) && value.rtt_ms >= 0 && value.rtt_ms < 60000 ? value.rtt_ms : null;
    const loss = typeof value.loss_percent === 'number' && Number.isFinite(value.loss_percent) && value.loss_percent >= 0 && value.loss_percent <= 100 ? value.loss_percent : null;
    if (value.status === 'ok' && (rtt === null || loss === null)) continue;
    result[key] = {status:value.status, rtt_ms:value.status === 'ok' ? rtt : null,
      loss_percent:value.status === 'timeout' ? 100 : value.status === 'error' ? null : loss,
      measured_at:value.measured_at,method:'icmp_ipv4',host:String(value.host || '').slice(0,45),
      city:String(value.city || '').slice(0,60),name:String(value.name || '').slice(0,60),
      sent:Number.isInteger(value.sent) && value.sent >= 0 && value.sent <= 3 ? value.sent : 0,
      received:Number.isInteger(value.received) && value.received >= 0 && value.received <= 3 ? value.received : 0};
  }
  return result;
}

export function referenceResult(raw) {
  // Speed tests run ON the VPS. Domestic receiving is VPS transmitting.
  const numberOrNull = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
  return {
    id: String(raw.id), operator: String(raw.operator), city: String(raw.city || ''),
    target: String(raw.target || ''), measured_at: Number(raw.measured_at),
    period: raw.period, status: raw.status, note: String(raw.note || ''),
    download_mbps: numberOrNull(raw.vps_tx_mbps), upload_mbps: numberOrNull(raw.vps_rx_mbps),
    duration_seconds: numberOrNull(raw.duration_seconds), wire_bytes: numberOrNull(raw.wire_bytes),
    reference: true, perspective: 'domestic', method: String(raw.method || 'single_connection_http'),
    download_samples: Math.min(3, Math.max(0, Number(raw.tx_samples) || 0)),
    upload_samples: Math.min(3, Math.max(0, Number(raw.rx_samples) || 0)),
  };
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'} });
}

function finish(response, request) {
  // Keep the 20-second cache inside the Worker only. Public status is live
  // data: a zone's browser-cache TTL must not turn it into hours-old readings.
  if (new URL(request.url).pathname === '/api/status') {
    response.headers.set('Cache-Control', 'no-store');
  }
  const origin = request.headers.get('Origin');
  if (ORIGINS.has(origin)) {
    response.headers.set('Access-Control-Allow-Origin', origin);
    response.headers.set('Vary', 'Origin');
  }
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  return response;
}

async function hash(value) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))].map(n => n.toString(16).padStart(2, '0')).join('');
}

async function readBody(request) {
  if (Number(request.headers.get('Content-Length')) > MAX_BODY) throw new Error('body_too_large');
  const reader = request.body?.getReader();
  if (!reader) throw new Error('missing_body');
  let size = 0;
  const parts = [];
  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BODY) { await reader.cancel(); throw new Error('body_too_large'); }
    parts.push(value);
  }
  const bytes = new Uint8Array(size);
  let position = 0;
  for (const part of parts) { bytes.set(part, position); position += part.length; }
  return JSON.parse(new TextDecoder().decode(bytes));
}

async function ingest(request, env, id) {
  const node = await env.DB.prepare('SELECT id, token_hash, monthly_budget_bytes FROM nodes WHERE id = ?').bind(id).first();
  const authorization = request.headers.get('Authorization') || '';
  if (!node || !authorization.startsWith('Bearer ') || await hash(authorization.slice(7)) !== node.token_hash) return json({error:'unauthorized'}, 401);
  let body;
  try { body = await readBody(request); }
  catch (error) { return json({error:error.message === 'body_too_large' ? 'body_too_large' : 'invalid_json'}, error.message === 'body_too_large' ? 413 : 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({error:'invalid_report'}, 400);
  const now = Math.floor(Date.now() / 1000);
  const metrics = {};
  for (const key of METRIC_KEYS) {
    const value = body.metrics?.[key];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return json({error:'invalid_metrics'}, 400);
    metrics[key] = value;
  }
  if (metrics.cpu_percent > 100 || metrics.memory_used_bytes > metrics.memory_total_bytes || metrics.disk_used_bytes > metrics.disk_total_bytes) return json({error:'invalid_metrics'}, 400);
  metrics.os = String(body.metrics.os || '').slice(0, 100);
  metrics.cpu_model = String(body.metrics.cpu_model || '').slice(0, 120);
  metrics.arch = String(body.metrics.arch || '').slice(0, 40);
  metrics.kernel = String(body.metrics.kernel || '').slice(0, 100);
  for (const key of OPTIONAL_METRICS) {
    const value = body.metrics[key];
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) metrics[key] = value;
  }
  metrics.probes = normalizeProbes(body.probes, now);
  const month = new Date(Date.now() + 8*3600*1000).toISOString().slice(0, 7);
  const reportedBudget = body.budget || {};
  const budget = {
    month: String(reportedBudget.month || month).slice(0, 7),
    used_bytes: Number.isFinite(reportedBudget.used_bytes) ? Math.max(0, reportedBudget.used_bytes) : 0,
    limit_bytes: node.monthly_budget_bytes,
    speed_enabled: reportedBudget.speed_enabled === true,
    status: String(reportedBudget.status || 'awaiting_configuration').slice(0, 120),
  };
  const serialized = JSON.stringify(metrics);
  const statements = [
    env.DB.prepare('INSERT INTO latest(node_id,updated_at,metrics,budget) VALUES(?,?,?,?) ON CONFLICT(node_id) DO UPDATE SET updated_at=excluded.updated_at,metrics=excluded.metrics,budget=excluded.budget').bind(id, now, serialized, JSON.stringify(budget)),
    env.DB.prepare('INSERT OR REPLACE INTO history(node_id,bucket,metrics) VALUES(?,?,?)').bind(id, Math.floor(now / 300) * 300, serialized),
  ];
  for (const raw of (Array.isArray(body.benchmarks) ? body.benchmarks : []).slice(0, 8)) {
    if (!/^[a-zA-Z0-9_-]{8,100}$/.test(raw.id || '') || !['ct','cu','cm'].includes(raw.operator) || !['day','peak','manual'].includes(raw.period) || !['ok','failed','short_sample','budget_exhausted'].includes(raw.status) || !Number.isFinite(raw.measured_at) || raw.measured_at > now + 300 || raw.measured_at < now - 86400 * 30) return json({error:'invalid_benchmark'}, 400);
    const result = referenceResult(raw);
    result.target = result.target.slice(0, 160);
    result.note = result.note.slice(0, 240);
    result.city = result.city.slice(0, 60);
    statements.push(env.DB.prepare('INSERT OR IGNORE INTO benchmarks(id,node_id,measured_at,operator,period,result) VALUES(?,?,?,?,?,?)').bind(result.id,id,result.measured_at,result.operator,result.period,JSON.stringify(result)));
  }
  await env.DB.batch(statements);
  return json({ok:true,server_time:now});
}

async function publicStatus(env) {
  const rows = await env.DB.prepare('SELECT n.id,n.name,n.provider,n.region,n.bandwidth_mbps,n.advertised_route,n.purchase_url,n.monthly_budget_bytes,l.updated_at,l.metrics,l.budget FROM nodes n LEFT JOIN latest l ON l.node_id=n.id ORDER BY n.sort_order,n.id').all();
  const samples = await env.DB.prepare('SELECT node_id,result FROM benchmarks WHERE measured_at > ? ORDER BY measured_at DESC LIMIT 500').bind(Math.floor(Date.now()/1000)-7*86400).all();
  const latencyRows = await env.DB.prepare('SELECT node_id,bucket,metrics FROM history WHERE bucket > ? ORDER BY bucket').bind(Math.floor(Date.now()/1000)-7200).all();
  const now = Math.floor(Date.now()/1000);
  return json({
    generated_at:now, timezone:'Asia/Shanghai', perspective:'domestic',
    nodes:rows.results.map(row=>{
      const {probes={},...metrics} = row.metrics ? JSON.parse(row.metrics) : {};
      const history = latencyRows.results.filter(item=>item.node_id===row.id).flatMap(item=>{
        const readings = JSON.parse(item.metrics).probes;
        if (!readings || !Object.keys(readings).length) return [];
        const at = Math.max(...Object.values(readings).map(p=>p.measured_at));
        const point = {at,loss:{}};
        for (const key of ['ct','cu','cm','bd']) {
          const p = readings[key];
          point[key] = p && p.status !== 'error' && at-p.measured_at<180 ? p.rtt_ms : false;
          point.loss[key] = p && p.status !== 'error' ? p.loss_percent : false;
        }
        return [point];
      }).slice(-20);
      return {
      id:row.id,name:row.name,provider:row.provider,region:row.region,
      bandwidth_mbps:row.bandwidth_mbps,advertised_route:row.advertised_route,
      route_verification:'advertised',purchase_url:row.purchase_url,
      monthly_budget_bytes:row.monthly_budget_bytes,updated_at:row.updated_at,
      online:!!row.updated_at && now-row.updated_at<180,
      metrics:row.metrics?metrics:null, probes, probe_history:history,
      budget:row.budget?JSON.parse(row.budget):null,
      benchmarks:samples.results.filter(sample=>sample.node_id===row.id).map(sample=>JSON.parse(sample.result)),
    }}),
  });
}

async function cachedStatus(request, env) {
  if (typeof caches === 'undefined') return publicStatus(env);
  const url = new URL(request.url);
  const key = new Request(`${url.origin}/api/status`);
  const cached = await caches.default.match(key);
  if (cached) return new Response(cached.body,cached);
  const response = await publicStatus(env);
  response.headers.set('Cache-Control', 'public, max-age=20');
  await caches.default.put(key, response.clone());
  return response;
}

export default {
  async fetch(request, env) {
    let response;
    try {
      const path = new URL(request.url).pathname;
      if (request.method === 'OPTIONS') response = new Response(null, {status:204});
      else if (request.method === 'GET' && path === '/health') response = json({ok:true,service:'kjxv-vps-monitor'});
      else if (request.method === 'GET' && path === '/api/status') response = await cachedStatus(request,env);
      else if (request.method === 'GET' && /^\/api\/history\/[a-z0-9-]+$/.test(path)) {
        const id = path.split('/').pop();
        const result = await env.DB.prepare('SELECT bucket,metrics FROM history WHERE node_id=? AND bucket>? ORDER BY bucket').bind(id,Math.floor(Date.now()/1000)-86400).all();
        response = json({samples:result.results.map(row=>({at:row.bucket,...JSON.parse(row.metrics)}))});
      }
      else if (request.method === 'POST' && /^\/api\/ingest\/[a-z0-9-]+$/.test(path)) response = await ingest(request,env,path.split('/').pop());
      else response = json({error:'not_found'},404);
    } catch (_) { response = json({error:'temporarily_unavailable'},503); }
    return finish(response,request);
  },
  async scheduled(controller, env) {
    const cutoff = Math.floor(Date.now()/1000)-30*86400;
    await env.DB.batch([
      env.DB.prepare('DELETE FROM history WHERE bucket < ?').bind(cutoff),
      env.DB.prepare('DELETE FROM benchmarks WHERE measured_at < ?').bind(cutoff),
    ]);
  },
};
