import test from 'node:test';
import assert from 'node:assert/strict';
import worker, {referenceResult, normalizeProbes} from './worker.mjs';

const token='test-only-token';
const tokenHash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)))].map(n=>n.toString(16).padStart(2,'0')).join('');
const metrics={cpu_percent:5,memory_used_bytes:100,memory_total_bytes:1000,disk_used_bytes:200,disk_total_bytes:2000,uptime_seconds:500,rx_bps:100,tx_bps:200,cpu_cores:1};
function environment() {
  const writes=[];
  return {writes,DB:{
    prepare(sql) {return {sql,args:[],bind(...args){this.args=args;return this;},async first(){return {id:'jtti-hk',token_hash:tokenHash,monthly_budget_bytes:200e9};},async all(){return {results:[]};}};},
    async batch(statements){writes.push(...statements);return [];},
  }};
}
function request(body,credential=token){return new Request('https://example.com/api/ingest/jtti-hk',{method:'POST',headers:{Authorization:`Bearer ${credential}`,'Content-Type':'application/json'},body:JSON.stringify(body)});}

test('domestic download is VPS transmit, not VPS receive',()=>{
  const result=referenceResult({id:'sample-01',operator:'ct',measured_at:1,vps_tx_mbps:85,vps_rx_mbps:42,status:'ok'});
  assert.equal(result.download_mbps,85);
  assert.equal(result.upload_mbps,42);
  assert.equal(result.perspective,'domestic');
});
test('missing and failed speeds remain null, never invented zero',()=>{
  const result=referenceResult({id:'sample-02',operator:'ct',measured_at:1,status:'failed',vps_tx_mbps:-1});
  assert.equal(result.download_mbps,null);
  assert.equal(result.upload_mbps,null);
});
test('wrong token cannot write any metrics',async()=>{
  const env=environment();const response=await worker.fetch(request({metrics},'wrong'),env);
  assert.equal(response.status,401);assert.equal(env.writes.length,0);
});
test('impossible resource values are rejected',async()=>{
  const env=environment();const response=await worker.fetch(request({metrics:{...metrics,memory_used_bytes:2000}}),env);
  assert.equal(response.status,400);assert.equal(env.writes.length,0);
});
test('valid report stores metrics and ignores client-controlled budget limit',async()=>{
  const env=environment();const response=await worker.fetch(request({metrics,budget:{month:'2026-12',used_bytes:123,limit_bytes:999e12}}),env);
  assert.equal(response.status,200);assert.equal(env.writes.length,2);
  assert.equal(JSON.parse(env.writes[0].args[3]).limit_bytes,200e9);
});
test('benchmark normalization is persisted before public display',async()=>{
  const env=environment();const response=await worker.fetch(request({metrics,benchmarks:[{id:'sample-03',operator:'cu',period:'peak',status:'ok',measured_at:Math.floor(Date.now()/1000),vps_tx_mbps:70,vps_rx_mbps:30}]}),env);
  assert.equal(response.status,200);
  const result=JSON.parse(env.writes[2].args[5]);assert.equal(result.download_mbps,70);assert.equal(result.upload_mbps,30);
});
test('invalid benchmark rejects the entire report before writing',async()=>{
  const env=environment();const response=await worker.fetch(request({metrics,benchmarks:[{id:'sample-04',operator:'invalid',period:'peak',status:'ok',measured_at:1}]}),env);
  assert.equal(response.status,400);assert.equal(env.writes.length,0);
});
test('oversized ingest is rejected',async()=>{
  const env=environment();const response=await worker.fetch(request({metrics,padding:'x'.repeat(33000)}),env);
  assert.equal(response.status,413);assert.equal(env.writes.length,0);
});
test('public reads allow blog origin without enabling credentialed cross-origin requests',async()=>{
  const response=await worker.fetch(new Request('https://example.com/api/status',{headers:{Origin:'https://kjxv.net'}}),environment());
  assert.equal(response.status,200);assert.equal(response.headers.get('Access-Control-Allow-Origin'),'https://kjxv.net');
  assert.equal(response.headers.get('Access-Control-Allow-Credentials'),null);
  const result=await response.json();assert.ok(Array.isArray(result.nodes));
});

test('status reuses the short internal cache without permitting browser caching',async()=>{
  const original=globalThis.caches;
  let saved;
  let puts=0;
  globalThis.caches={default:{
    async match(){return saved?.clone();},
    async put(_key,response){saved=response.clone();puts++;},
  }};
  try {
    const env=environment();
    for (let i=0;i<2;i++) {
      const response=await worker.fetch(new Request('https://example.com/api/status',{headers:{Origin:'https://kjxv.net'}}),env);
      assert.equal(response.status,200);
      assert.equal(response.headers.get('Cache-Control'),'no-store');
      assert.equal(response.headers.get('Access-Control-Allow-Origin'),'https://kjxv.net');
      assert.ok(Array.isArray((await response.json()).nodes));
    }
    assert.equal(puts,1);
    assert.equal(saved.headers.get('Cache-Control'),'public, max-age=20');
  } finally {
    if(original===undefined)delete globalThis.caches;
    else globalThis.caches=original;
  }
});

test('probe zero, timeout, and local errors remain distinct',()=>{
  const now=Math.floor(Date.now()/1000);
  const base={method:'icmp_ipv4',measured_at:now,host:'1.1.1.1',city:'Anycast'};
  const result=normalizeProbes({ct:{...base,status:'ok',rtt_ms:0,loss_percent:0},cu:{...base,status:'timeout',rtt_ms:null},bd:{...base,status:'error',rtt_ms:null}},now);
  assert.equal(result.ct.rtt_ms,0);
  assert.equal(result.cu.rtt_ms,null);
  assert.equal(result.cu.loss_percent,100);
  assert.equal(result.bd.loss_percent,null);
});

test('invalid and old probe data cannot masquerade as a fresh measurement',()=>{
  const now=Math.floor(Date.now()/1000);
  const result=normalizeProbes({ct:{method:'icmp_ipv4',status:'ok',measured_at:now,rtt_ms:-1,loss_percent:0},cu:{method:'icmp_ipv4',status:'ok',measured_at:now-3601,rtt_ms:20,loss_percent:0}},now);
  assert.deepEqual(result,{});
});
