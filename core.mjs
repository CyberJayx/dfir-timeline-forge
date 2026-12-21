export function parseCSV(text){
  const lines=text.trim().split(/\r?\n/).filter(Boolean); if(!lines.length) return [];
  const head=splitRow(lines[0]).map(h=>h.trim());
  return lines.slice(1).map(l=>{const v=splitRow(l);const o={};head.forEach((h,i)=>o[h]=(v[i]||'').trim());return o;});
}
function splitRow(l){const out=[];let cur='',q=false;for(let i=0;i<l.length;i++){const c=l[i];if(c=='"'){if(q&&l[i+1]=='"'){cur+='"';i++;}else q=!q;}else if(c==','&&!q){out.push(cur);cur='';}else cur+=c;}out.push(cur);return out;}
export function parseArtefacts(text,filename=''){
  text=text.trim(); if(!text) return [];
  let rows=[];
  if(text.startsWith('[')||text.startsWith('{')){const j=JSON.parse(text);rows=Array.isArray(j)?j:(j.artefacts||j.events||j.records||[]);}
  else if(text.startsWith('<')){rows=[...text.matchAll(/<artefact([^>]*)>([\s\S]*?)<\/artefact>/g)].map(m=>{const o={};for(const a of m[1].matchAll(/(\w+)="([^"]*)"/g))o[a[1]]=a[2];o.body=m[2].trim();return o;});}
  else rows=parseCSV(text);
  return rows.map((r,i)=>normalize(r,i)).filter(r=>r.timestamp||r.summary).sort((a,b)=>String(a.timestamp).localeCompare(String(b.timestamp)));
}
function normalize(r,i){
  const get=(...ks)=>{for(const k of ks){if(r[k]!=null&&r[k]!=='')return String(r[k]);}return '';};
  return {id:get('id')||'A'+(i+1),timestamp:get('timestamp','time','date','datetime'),type:(get('type','kind','category')||'artefact').toLowerCase(),
  actor:get('actor','sender','from','person','name'),target:get('target','recipient','to','counterparty'),
  summary:get('summary','body','message','text','description','title'),location:get('location','place','address'),
  source:get('source','file','app','device')||'upload'};
}
export async function sha256(text){
  if(globalThis.crypto?.subtle){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
  const {createHash}=await import('node:crypto');return createHash('sha256').update(text).digest('hex');
}
export function buildGraph(events){
  const nodes=new Map(),edges=[];
  const add=(id,type)=>{if(!id)return;if(!nodes.has(id))nodes.set(id,{id,type,degree:0});nodes.get(id).degree++;};
  for(const e of events){add(e.actor,'person');add(e.target,'person');add(e.location,'place');
    if(e.actor&&e.target)edges.push({from:e.actor,to:e.target,label:e.type,at:e.timestamp});
    if(e.actor&&e.location)edges.push({from:e.actor,to:e.location,label:'at',at:e.timestamp});}
  return {nodes:[...nodes.values()].sort((a,b)=>b.degree-a.degree),edges};
}
export function answerQuestion(docs,question){
  const terms=question.toLowerCase().split(/\W+/).filter(w=>w.length>2&&!['what','when','where','who','the','and','did','does','show','find'].includes(w));
  const hits=[];
  docs.forEach((d,di)=>{String(d.text||d).split(/\r?\n/).forEach((line,li)=>{const low=line.toLowerCase();const score=terms.filter(t=>low.includes(t)).length;if(score&&line.trim())hits.push({score,doc:d.name||('Document '+(di+1)),line:li+1,text:line.trim()});});});
  hits.sort((a,b)=>b.score-a.score);
  const top=hits.slice(0,8);
  if(!top.length)return {answer:'No matching lines found in the uploaded material. Try different terms or add more documents.',citations:[]};
  return {answer:top.map(h=>h.text).join(' '),citations:top};
}
export const SAMPLE_DFIR=`timestamp,type,actor,target,summary,location,source
2026-12-01T08:02:00Z,chat,Amina Bello,Yusuf Lawal,"Meet at the office gate at 9",Lagos office,WhatsApp export (fictional)
2026-12-01T08:15:00Z,call,Amina Bello,Yusuf Lawal,Call lasted 4 minutes,,Call log (fictional)
2026-12-01T09:03:00Z,location,Amina Bello,,Device at office gate,Office gate,Location export (fictional)
2026-12-01T09:20:00Z,file,Yusuf Lawal,Amina Bello,Sent invoice-sample.pdf,,Files (fictional)
2026-12-01T10:00:00Z,chat,Yusuf Lawal,Amina Bello,"Payment confirmed for invoice sample",,WhatsApp export (fictional)`;
export const SAMPLE_CASE=`Case note (fictional). Amina Bello met Yusuf Lawal at the office gate on 1 December 2026.
The invoice sample file was sent at 09:20.
Payment was confirmed at 10:00 according to the chat export.
No other person was named in the documents provided.`;
