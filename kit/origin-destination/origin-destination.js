const asset=name=>new URL(name,import.meta.url).href;
const keys=['from','to'];
export class AtlasOriginDestination extends HTMLElement {
 static formAssociated=true;
 static observedAttributes=['required','default-from','default-to'];
 #internals;#entries=[];#from='';#to='';#disabled=false;#touched=false;
 constructor(){
  super();this.#internals=this.attachInternals();
  const r=this.attachShadow({mode:'open'});
  r.innerHTML=`
<style>
:host{display:block;color:#112a55;container-type:inline-size;font:500 .92rem/1.4 system-ui;--ink:#163667;--blue:#224aa8;--edge:#9eb2d3;--mono:ui-monospace,monospace}
*{box-sizing:border-box}h2,p{margin:0}[hidden]{display:none!important}
section{border:1px solid var(--edge);border-top:.32rem solid #2a50a3;background:#f7fbff;box-shadow:0 .38rem 1rem #17396814}
header{padding:.9rem 1.15rem .8rem;border-bottom:1px solid var(--edge);background:linear-gradient(90deg,#fdfdff 2%,#fdfdfff0 42%,#fdfdff28 91%),var(--plate) center right/cover,#fafcff}
h2{font:790 clamp(1.58rem,6.6cqi,2.6rem)/1.07 system-ui;letter-spacing:-.065em;margin-top:.28rem}
.kicker{font:750 .68rem/1.2 var(--mono);text-transform:uppercase;letter-spacing:.1em;color:#3c5682}
.pair-body{padding:.82rem 1.15rem}
.fields{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:end;gap:.48rem}
label{display:grid;gap:.25rem;min-width:0}
.caption{font:720 .71rem/1.2 var(--mono);text-transform:uppercase;color:#2e4776;margin-left:.1rem}
select,button{min-height:2.76rem;padding:.32rem .4rem;background:white;color:#153467;border:1px solid #a1b5d5;border-radius:.17rem;font:680 .8rem system-ui}
select{width:100%;min-width:0}
button{cursor:pointer;padding-inline:.63rem;background:#edf4ff}
button:disabled,select:disabled{opacity:.59;cursor:default}
:focus-visible{outline:2px solid #204fae;outline-offset:2px}
.track{position:relative;margin:.64rem 0 .21rem;height:.68rem;border-block:1px solid #698bbd;background:repeating-linear-gradient(90deg,#e7eef8 0 .55rem,#f8fbff .55rem .75rem);overflow:hidden}
.route{background:#1d51bd;width:100%;height:100%;visibility:hidden}
.track[data-complete] .route{visibility:visible}
.track[data-flipped] .route{animation:trace .3s cubic-bezier(.22,.76,.3,1) both}
@keyframes trace{from{transform:translateX(-100%)}to{transform:translateX(0)}}
footer{padding:.58rem 1.15rem .69rem;background:#eef4ff;border-top:1px solid var(--edge);color:var(--ink);font-weight:680;overflow-wrap:anywhere}
@container(max-width:24rem){header,.pair-body,footer{padding-inline:.67rem}.fields{grid-template-columns:minmax(0,1fr) auto}.from{grid-column:1}.to{grid-row:2;grid-column:1}.swap{grid-row:1/3;grid-column:2;align-self:center}}
@media(prefers-reduced-motion:reduce){.track[data-flipped] .route{animation:none}}
</style>
<section aria-labelledby="heading"><header><p class="kicker">Signal Atlas · Journey endpoints</p><h2 id="heading">Origin and Destination</h2></header>
<div class="pair-body"><div class="fields">
 <label class="from"><span class="caption">Origin</span><select data-key="from"></select></label>
 <button class="swap" type="button">Swap</button>
 <label class="to"><span class="caption">Destination</span><select data-key="to"></select></label>
</div><div class="track" aria-hidden="true"><div class="route"></div></div></div>
<footer role="status"></footer>
</section>`;
  r.querySelector('header').style.setProperty('--plate',`url("${asset('./endpoint-enamel.webp')}")`);
  r.querySelector('.fields').addEventListener('change',ev=>{
   const key=ev.target.dataset.key;
   if(this.#disabled||!keys.includes(key))return;
   this.#apply(key==='from'?ev.target.value:this.#from,key==='to'?ev.target.value:this.#to,'select');
  });
  r.querySelector('.swap').addEventListener('click',()=>{
   if(!this.#disabled&&this.#from&&this.#to)this.#apply(this.#to,this.#from,'swap');
  });
 }
 connectedCallback(){this.#options();this.#sync();}
 attributeChangedCallback(name){
  if(name!=='required'&&!this.#touched)this.#restoreDefaults();
  else this.#sync();
 }
 set stations(items){
  const ids=new Set();
  this.#entries=(Array.isArray(items)?items:[]).slice(0,150).flatMap(entry=>{
   if(typeof entry?.id!=='string'||!entry.id.trim()||ids.has(entry.id)||typeof entry.label!=='string'||!entry.label.trim())return [];
   ids.add(entry.id);return [{id:entry.id,label:entry.label.trim()}];
  });
  this.#options();
  if(this.#touched)this.#apply(this.#from,this.#to);
  else this.#restoreDefaults();
 }
 get value(){return {from:this.#from||null,to:this.#to||null};}
 set value(pair){this.#touched=true;this.#apply(pair?.from,pair?.to);}
 formResetCallback(){this.#touched=false;this.#restoreDefaults();}
 formDisabledCallback(disabled){this.#disabled=disabled;this.#sync();}
 formStateRestoreCallback(state){
  if(typeof state!=='string')return;
  try{this.value=JSON.parse(state);}catch{}
 }
 #restoreDefaults(){this.#apply(this.getAttribute('default-from'),this.getAttribute('default-to'));}
 #option(key){return this.shadowRoot.querySelector(`[data-key="${key}"]`);}
 #options(){
  for(const key of keys){
   const select=this.#option(key);
   select.replaceChildren(new Option(key==='from'?'Select an origin':'Select a destination',''));
   for(const entry of this.#entries)select.add(new Option(entry.label,entry.id));
  }
 }
 #apply(from,to,method){
  const prev=this.value,known=id=>this.#entries.some(entry=>entry.id===id);
  this.#from=known(from)?from:'';this.#to=known(to)&&to!==this.#from?to:'';
  if(method)this.#touched=true;
  this.#sync(method==='swap');
  if(method&&(prev.from!==this.value.from||prev.to!==this.value.to)){
   this.dispatchEvent(new CustomEvent('endpointchange',{detail:{...this.value,previous:prev,method},bubbles:true,composed:true}));
  }
 }
 #sync(flip=false){
  const r=this.shadowRoot,complete=Boolean(this.#from&&this.#to),none=!this.#entries.length;
  for(const key of keys){
   const select=this.#option(key);select.value=key==='from'?this.#from:this.#to;select.disabled=this.#disabled||none;
   const other=key==='from'?this.#to:this.#from;
   for(const o of select.options)o.disabled=Boolean(other&&o.value===other);
  }
  r.querySelector('.swap').disabled=this.#disabled||!complete;
  const track=r.querySelector('.track');track.toggleAttribute('data-complete',complete);track.removeAttribute('data-flipped');
  if(flip){void track.offsetWidth;track.setAttribute('data-flipped','');}
  this.#internals.setFormValue(complete&&!this.#disabled?JSON.stringify(this.value):null);
  const missing=!this.#disabled&&this.hasAttribute('required')&&!complete;
  if(missing&&!none)this.#internals.setValidity({valueMissing:true},'Choose two different stations.',this.#option(this.#from?'to':'from'));
  else if(missing)this.#internals.setValidity({valueMissing:true},'No stations are available.');
  else this.#internals.setValidity({});
  const label=id=>this.#entries.find(entry=>entry.id===id)?.label;
  r.querySelector('footer').textContent=complete?`${label(this.#from)} → ${label(this.#to)}`:none?'No stations available.':'Choose two different stations.';
 }
}
if(!customElements.get('atlas-origin-destination'))customElements.define('atlas-origin-destination',AtlasOriginDestination);
