const asset=name=>new URL(name,import.meta.url).href;
const MAX_CENTS=10_000_000;
const validAmount=n=>Number.isSafeInteger(n)&&n>0&&n<=MAX_CENTS;
const demoFare=240;
const demoCap=750;
export class AtlasFareCapMeter extends HTMLElement {
 static observedAttributes=['demo'];
 #account=null;
 #demoRides=[240,240];
 #format=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
 constructor(){
  super();
  const root=this.attachShadow({mode:'open'});
  root.innerHTML=`
<style>
:host{display:block;color:#12274f;container-type:inline-size;font:500 .9rem/1.4 system-ui;--ink:#172f65;--cobalt:#1844bf;--muted:#4d6283;--line:#9aaacc;--mono:ui-monospace,monospace}
*{box-sizing:border-box}h2,p,dl,dd{margin:0}[hidden]{display:none!important}
.ticket{background:#fbfaf4;border:1px solid #a0afc8;box-shadow:0 10px 20px #24426519}
.ticket-head{padding:1.15rem 1.35rem .95rem;background:linear-gradient(90deg,#fbfaf4 5%,#fbfaf4ee 42%,#fbfaf42a 100%),var(--ticket-print) right center/cover,#fbfaf4;border-bottom:1px dashed #7d92ba}
.code{font:720 .67rem/1 var(--mono);color:#21487e;text-transform:uppercase;letter-spacing:.12em}
h2{font:795 clamp(1.7rem,7cqi,3rem)/1 system-ui;letter-spacing:-.07em;margin-top:.46rem}
.body{padding:1.05rem 1.35rem 1.15rem}
.total{font:780 clamp(2.1rem,8cqi,3.7rem)/1 var(--mono);letter-spacing:-.085em;color:var(--ink);overflow-wrap:anywhere}
.cap{font:700 .79rem/1.2 var(--mono);color:var(--muted);margin-top:.25rem}
.track{position:relative;isolation:isolate;margin:.8rem 0 .6rem;height:2.45rem;background:#e6edf9;border:1px solid #9caec9;overflow:hidden}
.credit{height:100%;background:#204cc7;transform:scaleX(var(--part,0));transform-origin:left;transition:transform .42s cubic-bezier(.16,.72,.24,1)}
.track::after{content:"";position:absolute;pointer-events:none;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 1px),#f8faffaa calc(10% - 1px) 10%)}
[data-capped] .credit{background:#ffc849}
.ticks{display:flex;justify-content:space-between;gap:.5rem;color:var(--muted);font:680 .68rem/1.2 var(--mono)}
.outcome{font-weight:720;margin-top:.78rem}
.count{margin-top:.2rem;color:var(--muted);font-size:.84rem}
.actions{display:flex;gap:.5rem;flex-wrap:wrap;padding:.65rem 1.35rem;border-top:1px dashed #9aaacc;background:#f6f8fe}
button{min-height:2.75rem;padding:.4rem .68rem;border:1px solid #7c94bb;border-radius:.2rem;background:white;color:#102853;font:700 .78rem system-ui;cursor:pointer}
button:first-child{background:#173da7;border-color:#173da7;color:white}
button:disabled{opacity:.5;cursor:default}button:focus-visible{outline:2px solid #164fd4;outline-offset:2px}
@container(max-width:27rem){.ticket-head,.body,.actions{padding-inline:.78rem}}
@media(prefers-reduced-motion:reduce){.credit{transition:none}}
</style>
<section class="ticket" aria-labelledby="fare-title">
 <header class="ticket-head"><p class="code">Signal Atlas · Fare ledger</p><h2 id="fare-title">Fare cap meter</h2></header>
 <div class="body">
  <div class="readout" hidden>
   <p class="total"></p><p class="cap"></p>
   <div class="track" role="progressbar" aria-label="Fare cap progress" aria-valuemin="0"><div class="credit" aria-hidden="true"></div></div>
   <div class="ticks" aria-hidden="true"><span>NO SPEND</span><span>DAILY CAP</span></div>
  </div>
  <div role="status" aria-atomic="true"><p class="outcome">No fare history supplied.</p><p class="count"></p></div>
 </div>
 <div class="actions" hidden><button class="add" type="button">Add demo ride</button><button class="undo" type="button">Undo last ride</button></div>
</section>`;
  root.querySelector('.ticket-head').style.setProperty('--ticket-print',`url("${asset('./ticket-print.webp')}")`);
  root.querySelector('.add').addEventListener('click',()=>this.#edit(true));
  root.querySelector('.undo').addEventListener('click',()=>this.#edit(false));
 }
 connectedCallback(){this.#paint();}
 attributeChangedCallback(){this.#paint();}
 get summary(){
  const info=this.#account??(this.hasAttribute('demo')?{capCents:demoCap,charges:this.#demoRides}:null);
  if(!info)return null;
  const nominalCents=info.charges.reduce((a,b)=>a+b,0);
  const paidCents=Math.min(info.capCents,nominalCents);
  return {capCents:info.capCents,nominalCents,paidCents,remainingCents:info.capCents-paidCents,savedCents:nominalCents-paidCents,rides:info.charges.length};
 }
 set ledger(value){
  this.#account=null;
  this.#format=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
  if(value&&validAmount(value.capCents)&&Array.isArray(value.charges)){
   const currency=typeof value.currency==='string'&&/^[A-Z]{3}$/.test(value.currency)?value.currency:'USD';
   // Data is in cents. Only display currencies whose ordinary minor unit is two digits.
   const fmt=new Intl.NumberFormat('en-US',{style:'currency',currency});
   if(fmt.resolvedOptions().maximumFractionDigits===2){
    this.#format=fmt;
    this.#account={capCents:value.capCents,charges:value.charges.slice(0,500).filter(validAmount)};
   }
  }
  this.#paint();
 }
 #edit(add){
  if(this.#account||!this.hasAttribute('demo'))return;
  const undo=this.shadowRoot.querySelector('.undo'),button=this.shadowRoot.querySelector('.add');
  if(add&&this.#demoRides.length<24)this.#demoRides.push(demoFare);
  else if(!add&&this.#demoRides.length)this.#demoRides.pop();
  else return;
  const focused=this.shadowRoot.activeElement;
  this.#paint();
  if(focused?.disabled)(add?undo:button).focus({preventScroll:true});
 }
 #paint(){
  const root=this.shadowRoot, info=this.summary;
  const demo=this.hasAttribute('demo')&&!this.#account;
  const action=root.querySelector('.actions'),box=root.querySelector('.readout'),track=root.querySelector('.track');
  action.hidden=!demo;box.hidden=!info;
  root.querySelector('.add').disabled=this.#demoRides.length>=24;
  root.querySelector('.undo').disabled=this.#demoRides.length===0;
  const outcome=root.querySelector('.outcome'),count=root.querySelector('.count');
  if(!info){outcome.textContent='No fare history supplied.';count.textContent='';return;}
  const amount=n=>this.#format.format(n/100);
  root.querySelector('.total').textContent=amount(info.paidCents);
  root.querySelector('.cap').textContent=`paid of ${amount(info.capCents)} daily cap`;
  track.style.setProperty('--part',String(info.paidCents/info.capCents));
  track.toggleAttribute('data-capped',info.remainingCents===0);
  track.setAttribute('aria-valuemax',String(info.capCents));
  track.setAttribute('aria-valuenow',String(info.paidCents));
  track.setAttribute('aria-valuetext',`${amount(info.paidCents)} of ${amount(info.capCents)}`);
  outcome.textContent=info.remainingCents===0?'Daily cap reached':`${amount(info.remainingCents)} to the daily cap`;
  count.textContent=`${info.rides} ${info.rides===1?'ride':'rides'} · ${amount(info.savedCents)} saved${demo?' · Demo only':''}`;
 }
}
if(!customElements.get('atlas-fare-cap-meter'))customElements.define('atlas-fare-cap-meter',AtlasFareCapMeter);
