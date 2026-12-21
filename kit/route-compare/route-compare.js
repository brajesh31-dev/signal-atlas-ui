const asset=name=>new URL(name,import.meta.url).href;
const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const metrics={
 time:{key:'minutes',label:'Travel time',format:n=>`${n} min`,lead:'faster'},
 cost:{key:'cents',label:'Fare',format:n=>money.format(n/100),lead:'cheaper'},
 transfers:{key:'transfers',label:'Transfers',format:n=>`${n} ${n===1?'transfer':'transfers'}`,lead:'fewer transfers'}
};
const valid=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
function sanitize(r){
 if(typeof r?.name!=='string'||!r.name.trim()||!valid(r.minutes,1440)||!valid(r.cents,1000000)||!valid(r.transfers,100))return null;
 return {name:r.name.trim(),minutes:r.minutes,cents:r.cents,transfers:r.transfers};
}
export class AtlasRouteCompare extends HTMLElement {
 #routes=[];#metric='time';
 constructor(){
  super();
  const root=this.attachShadow({mode:'open'});
  root.innerHTML=`
<style>
:host{display:block;container-type:inline-size;color:#142b54;font:500 .9rem/1.4 system-ui;--mono:ui-monospace,monospace;--ink:#182d56;--blue:#234bb3;--line:#aebfdb}
*{box-sizing:border-box}[hidden]{display:none!important}h2,p{margin:0}
section{background:#f9fbff;border:1px solid #8ea7ce;box-shadow:0 .44rem .9rem #1d36631a}
header{padding:.98rem 1.2rem .75rem;border-top:.35rem solid #1c479e}
.kicker{color:#3c5480;font:750 .68rem/1.2 var(--mono);text-transform:uppercase;letter-spacing:.12em}
h2{font:790 clamp(1.7rem,7cqi,2.6rem)/1 system-ui;letter-spacing:-.067em;margin:.32rem 0 .22rem}
.panel{padding:.8rem 1.2rem;min-width:0;border-block:1px solid var(--line);background:linear-gradient(90deg,#fbfaf1f7,#fbfaf1b8),var(--workprint) center/cover,#f8f6ea}
fieldset{border:0;padding:0;margin:0;min-width:0}
legend{font:700 .73rem/1.3 var(--mono);color:#3e557d;padding:0 0 .35rem}
.metrics{display:flex;gap:.45rem;flex-wrap:wrap}
label{display:inline-flex;gap:.35rem;align-items:center;min-height:2.75rem;padding:.35rem .55rem;border:1px solid #9db0ce;border-radius:.17rem;color:var(--ink);background:#fff;font-weight:690;cursor:pointer}
label:has(:checked){background:#dfebff;border-color:var(--blue)}
label:has(:focus-visible){outline:2px solid var(--blue);outline-offset:2px}
label input{margin:0;accent-color:var(--blue)}
.pair{display:grid;gap:1rem;margin-top:1rem}
.route{min-width:0}
.topline{display:flex;align-items:baseline;justify-content:space-between;gap:.6rem}
.name{font-weight:750;overflow-wrap:anywhere}
.value{font:760 .83rem/1.15 var(--mono);white-space:nowrap;color:var(--ink)}
.bar{position:relative;height:.78rem;margin:.3rem 0;background:#e2e9f3;border:1px solid #9bafcf;isolation:isolate}
.fill{height:100%;transform:scaleX(var(--ratio,0));transform-origin:left;background:#244bb2;transition:transform .34s cubic-bezier(.22,.72,.29,1)}
.route:nth-child(2) .fill{background:#597a9a}
.bar::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 1px),#f7fbff88 calc(10% - 1px) 10%);pointer-events:none}
.facts{font-size:.77rem;color:#405778}
.scale{margin-top:.56rem;color:#405778;font:650 .7rem/1.2 var(--mono)}
footer{padding:.65rem 1.2rem .72rem;min-height:2.75rem;font-weight:720}
@container(max-width:26rem){header,.panel,footer{padding-inline:.73rem}.metrics{gap:.25rem}label{font-size:.76rem}}
@media(prefers-reduced-motion:reduce){.fill{transition:none}}
</style>
<section aria-labelledby="heading">
<header><p class="kicker">Signal Atlas · Itinerary desk</p><h2 id="heading">Route Compare</h2></header>
<div class="panel" hidden>
 <fieldset><legend>Compare by</legend><div class="metrics">
 <label><input name="metric" type="radio" value="time" checked>Time</label>
 <label><input name="metric" type="radio" value="cost">Fare</label>
 <label><input name="metric" type="radio" value="transfers">Transfers</label>
 </div></fieldset>
 <div class="pair">
  <div class="route"><div class="topline"><span class="name"></span><span class="value"></span></div><div class="bar" aria-hidden="true"><div class="fill"></div></div><p class="facts"></p></div>
  <div class="route"><div class="topline"><span class="name"></span><span class="value"></span></div><div class="bar" aria-hidden="true"><div class="fill"></div></div><p class="facts"></p></div>
 </div>
 <p class="scale"></p>
</div>
<footer role="status"></footer>
</section>`;
  root.querySelector('.panel').style.setProperty('--workprint',`url("${asset('./route-workprint.webp')}")`);
  root.querySelector('fieldset').addEventListener('change',ev=>{
   const next=ev.target.value,previous=this.#metric;
   if(next===previous||!Object.hasOwn(metrics,next))return;
   this.#metric=next;this.#paint();
   this.dispatchEvent(new CustomEvent('routecomparechange',{detail:{metric:next,previous},bubbles:true,composed:true}));
  });
 }
 set routes(values){
  const items=Array.isArray(values)&&values.length===2?values.map(sanitize):[];
  this.#routes=items.length===2&&items.every(Boolean)?items:[];
  this.#paint();
 }
 get metric(){return this.#metric;}
 connectedCallback(){this.#paint();}
 #paint(){
  const r=this.shadowRoot,has=this.#routes.length===2;
  r.querySelector('.panel').hidden=!has;
  if(!has){r.querySelector('footer').textContent='Provide two complete itineraries to compare.';return;}
  const config=metrics[this.#metric], [a,b]=this.#routes.map(v=>v[config.key]), max=Math.max(a,b);
  for(const [i,node] of [...r.querySelectorAll('.route')].entries()){
   const route=this.#routes[i], value=route[config.key];
   node.querySelector('.name').textContent=route.name;
   node.querySelector('.value').textContent=config.format(value);
   node.querySelector('.bar').style.setProperty('--ratio',max>0?value/max:0);
   node.querySelector('.facts').textContent=`${route.minutes} min · ${money.format(route.cents/100)} · ${metrics.transfers.format(route.transfers)}`;
  }
  r.querySelector('.scale').textContent=`${config.label} · shared scale: ${config.format(0)} to ${config.format(max)}`;
  const winner=this.#routes[a<b?0:1];
  const diff=Math.abs(a-b);
  r.querySelector('footer').textContent=a===b?`Tied on ${config.label.toLowerCase()}.`
   :this.#metric==='transfers'?`${winner.name} has ${diff} fewer ${diff===1?'transfer':'transfers'}.`
   :`${winner.name} is ${config.format(diff)} ${config.lead}.`;
 }
}
if(!customElements.get('atlas-route-compare'))customElements.define('atlas-route-compare',AtlasRouteCompare);
