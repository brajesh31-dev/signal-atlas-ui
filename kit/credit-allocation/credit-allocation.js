const tokenTray = new URL('./credit-tray.webp', import.meta.url).href;
const bounded=(val,max)=>Number.isSafeInteger(val)&&val>=0&&val<=max;
function node(tag,cls,label=''){
 const elem=document.createElement(tag);if(cls)elem.className=cls;
 if(label)elem.textContent=label;return elem;
}
export class AtlasCreditAllocation extends HTMLElement {
 static formAssociated=true;
 #form=this.attachInternals();
 #plan=null;
 #values=[];
 #rows=[];
 #bits;
 #disabled=false;
 constructor(){
  super();
  const r=this.attachShadow({mode:'open'});
  r.innerHTML=`<style>
  :host{display:block;container-type:inline-size;color:#163052;font:500 1rem/1.35 system-ui}
  *{box-sizing:border-box}h2,p{margin:0}[hidden]{display:none!important}
  .case{position:relative;isolation:isolate;border:1px solid #889fc0;background:#2a5190;padding:clamp(.55rem,4cqi,1.4rem)}
  .photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1}
  .tray{max-width:33rem;margin:clamp(.5rem,5cqi,1.5rem) auto 0;border:1px solid #8199b6;background:#fbf7e9;
    box-shadow:0 .57rem 1.2rem #09234a9e;padding:clamp(.6rem,3.3cqi,1.1rem)}
  .plate{font:740 .65rem/1.3 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;color:#375a86}
  h2{font-size:clamp(1.25rem,5cqi,2rem);letter-spacing:-.05em;line-height:1.06;margin:.23rem 0 .59rem}
  .meter{height:.74rem;border:1px solid #6b86ac;background:#dce7f7;margin:.32rem 0 .46rem;overflow:hidden}
  .marked{height:100%;width:var(--used,0%);background:repeating-linear-gradient(90deg,#245587 0 10px,#3a6ca2 10px 12px);transition:width .19s ease-out}
  [role=status]{font-size:.77rem;color:#2f4c75;font-weight:735}
  .rows{display:grid;margin-top:.5rem;gap:.31rem}.target{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.4rem;align-items:center;
   border:1px solid #a2b2cb;background:#f8fafc;padding:.25rem .39rem;min-height:48px}
  .label{font-size:.82rem;display:block;overflow-wrap:anywhere}.limit{display:block;font-size:.68rem;color:#435b7b}
  .keypad{display:grid;grid-template-columns:auto minmax(4.4rem,auto) auto;gap:.16rem;align-items:center;text-align:center}
  .figure{font:725 .7rem/1.35 ui-monospace,monospace;white-space:nowrap}
  button{width:44px;height:44px;border:1px solid #7591b8;background:#e5eefb;color:#173b6b;font:780 1.13rem system-ui;cursor:pointer}
  button:disabled{background:#eaebee;color:#546781;cursor:default}
  button:focus-visible{outline:2px solid #26549c;outline-offset:2px}
  .note{color:#3d5577;font-size:.69rem;margin-top:.44rem}
  @media(prefers-reduced-motion:reduce){.marked{transition:none}}
  </style><div class="case"><img class="photo" alt="" aria-hidden="true"><div class="tray">
  <p class="plate">Token counter · preview only</p><h2>Credit allocation</h2>
  <p role="status"></p><div class="meter" aria-hidden="true"><div class="marked"></div></div>
  <div class="rows"></div><p class="note">Changes are a proposed allocation. No balance is charged.</p>
  </div></div>`;
  this.#bits={status:r.querySelector('[role=status]'),meter:r.querySelector('.meter'),rows:r.querySelector('.rows')};
  r.querySelector('img').src=tokenTray;
  this.#render();
 }
 set plan(value){
  this.#plan=null;
  const {balanceMinor,stepMinor,currency,items}=value||{};
  if(bounded(balanceMinor,100_000_000)&&bounded(stepMinor,100_000_000)&&stepMinor>0&&typeof currency==='string'&&/^[A-Z]{3}$/.test(currency)&&
   Array.isArray(items)&&items.length>0&&items.length<=20){
   const seen=new Set(), rows=[];
   for(const row of items){
    const label=typeof row?.label==='string'?row.label.trim().slice(0,65):'';
    if(typeof row?.id!=='string'||!/^[A-Za-z0-9_-]{1,45}$/.test(row.id)||seen.has(row.id)||!label||
     !bounded(row.capMinor,100_000_000)||typeof row.eligible!=='boolean')break;
    seen.add(row.id);rows.push({id:row.id,label,cap:row.capMinor,eligible:row.eligible});
   }
   if(rows.length===items.length){
    const format=new Intl.NumberFormat('en-US',{style:'currency',currency,currencyDisplay:'code'});
    const divisor=10**format.resolvedOptions().maximumFractionDigits;
    this.#plan={balance:balanceMinor,step:stepMinor,rows,money:n=>format.format(n/divisor).replace(/\u00a0/g,' ')};
   }
  }
  this.formResetCallback();
 }
 get value(){return this.#plan?Object.fromEntries(this.#plan.rows.flatMap((row,i)=>this.#values[i]?[[row.id,this.#values[i]]]:[])):null;}
 formDisabledCallback(disabled){this.#disabled=disabled;this.#update();}
 formResetCallback(){this.#values=this.#plan?.rows.map(()=>0)||[];this.#render();}
 #render(){
  this.#bits.rows.replaceChildren();this.#rows=[];
  for(const [i,row] of (this.#plan?.rows||[]).entries()){
   const box=node('div','target'),copy=node('div'),pad=node('div','keypad');
   const name=node('strong','label',row.label),cap=node('span','limit',row.eligible?`Cap ${this.#plan.money(row.cap)}`:'Not eligible');
   const lower=node('button','','−'),higher=node('button','','+'),amount=node('span','figure');
   lower.type=higher.type='button';
   lower.setAttribute('aria-label','Remove credit from '+row.label);
   higher.setAttribute('aria-label','Add credit to '+row.label);
   lower.addEventListener('click',()=>this.#move(i,-1));
   higher.addEventListener('click',()=>this.#move(i,1));
   copy.append(name,cap);pad.append(lower,amount,higher);box.append(copy,pad);
   this.#bits.rows.append(box);this.#rows.push({lower,higher,amount});
  }
  this.#update();
 }
 #move(i,delta){
  if(this.#disabled||!this.#plan)return;
  const {rows,balance,step}=this.#plan;
  const row=rows[i];if(!row?.eligible)return;
  const previous=this.#values[i], available=balance-this.#values.reduce((a,b)=>a+b,0);
  const next=delta>0?previous+Math.min(available,row.cap-previous,step):Math.max(0,previous-step);
  if(previous===next)return;
  const {lower,higher}=this.#rows[i];
  const source=delta>0?higher:lower, peer=delta>0?lower:higher;
  const focused=this.shadowRoot.activeElement===source;
  this.#values[i]=next;this.#update();
  if(focused&&source.disabled&&!peer.disabled)peer.focus();
  this.dispatchEvent(new CustomEvent('change',{bubbles:true,composed:true,
    detail:{item:row.id,previous,amount:next,value:this.value}}));
 }
 #update(){
  const {status,meter}=this.#bits;
  const p=this.#plan;meter.hidden=!p;
  if(!p){status.textContent='No valid credit plan supplied.';this.#form.setFormValue(null);return;}
  const used=this.#values.reduce((a,b)=>a+b,0),available=p.balance-used;
  status.textContent=`${p.money(available)} remaining · ${p.money(used)} allocated`;
  meter.style.setProperty('--used',(p.balance?used/p.balance*100:0)+'%');
  this.#rows.forEach((r,i)=>{
   const row=p.rows[i],value=this.#values[i];
   r.amount.textContent=p.money(value);
   r.lower.disabled=this.#disabled||!row.eligible||value===0;
   r.higher.disabled=this.#disabled||!row.eligible||available===0||value===row.cap;
  });
  this.#form.setFormValue(JSON.stringify(this.value));
 }
}
if(!customElements.get('atlas-credit-allocation'))customElements.define('atlas-credit-allocation',AtlasCreditAllocation);
