const text=x=>typeof x==='string'?x.trim():'';
function crowd(car){
 if(car.closed)return {key:'closed',label:'Not available',ratio:null};
 if(!Number.isSafeInteger(car.people)||car.people<0||!Number.isSafeInteger(car.capacity)||car.capacity<=0)return {key:'unknown',label:'Occupancy unknown',ratio:null};
 const ratio=car.people/car.capacity;
 return ratio>=1?{key:'full',label:'Full',ratio}:ratio>=.8?{key:'high',label:'High',ratio}:ratio>=.5?{key:'moderate',label:'Moderate',ratio}:{key:'low',label:'Low',ratio};
}
const el=(tag,cls,str)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(str!==undefined)n.textContent=str;return n;};
export class AtlasCarriageCrowding extends HTMLElement {
 static formAssociated=true;
 static observedAttributes=['default-value','required'];
 #internals;#cars=[];#picked='';#disabled=false;#touched=false;#stamp='';
 constructor(){
  super();this.#internals=this.attachInternals();const r=this.attachShadow({mode:'open'});
  r.innerHTML=`
<style>
:host{display:block;container-type:inline-size;font:500 .9rem/1.43 system-ui;color:#172f5a;--line:#aebfd9;--blue:#2452a7;--mono:ui-monospace,monospace}
*{box-sizing:border-box}h2,p{margin:0}
section{background:#fafdff;border:1px solid #91aace;border-top:.26rem solid #2850a4}
header{padding:.86rem 1.11rem .66rem;background:linear-gradient(90deg,#fcfdff 9%,#fcfdffe8 47%,#fcfdff33 94%),var(--car) center right/cover,#f9fcff;border-bottom:1px solid var(--line)}
.code{font:730 .68rem/1.24 var(--mono);text-transform:uppercase;letter-spacing:.11em;color:#375681}
h2{font:780 clamp(1.65rem,6.7cqi,2.68rem)/1.05 system-ui;letter-spacing:-.065em;margin:.23rem 0 .15rem}
.body{padding:.65rem 1.1rem .69rem}
fieldset{border:0;padding:0;margin:0;min-width:0}legend{font:700 .73rem/1.24 var(--mono);color:#365780;padding:0 0 .43rem}
.train{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.43rem}
.car{display:grid;gap:.31rem;grid-template-columns:auto minmax(0,1fr);align-items:center;min-height:3.12rem;min-width:0;padding:.32rem .39rem;background:#f0f6ff;border:1px solid #a7bad8;border-radius:.15rem;cursor:pointer}
.car:has(:checked){border-color:#244fAA;box-shadow:inset 0 0 0 1px #244faa;background:#e1edff}
.car:has(:focus-visible){outline:2px solid #2350a0;outline-offset:-2px}
.car:has(:disabled){opacity:.59;cursor:default}
.car input{margin:0;accent-color:var(--blue)}
.carword{font-size:.79rem;font-weight:740;overflow-wrap:anywhere}
.band{display:block;font:720 .68rem/1.16 var(--mono);color:#3b5880}
.windows{grid-column:1/-1;height:.3rem;border-radius:.12rem;background:#d4e1f4;overflow:hidden}
.fill{display:block;height:100%;width:100%;transform-origin:left;transform:scaleX(var(--load,0));background:#3b63b9}
.car[data-band=high] .fill,.car[data-band=full] .fill{background:#ae721a}
.car[data-band=unknown] .windows,.car[data-band=closed] .windows{background:repeating-linear-gradient(120deg,#dee6f2 0 3px,#f4f8ff 3px 6px)}
footer{padding:.51rem 1.1rem .64rem;background:#edf4ff;border-top:1px solid var(--line);color:#274775;overflow-wrap:anywhere}
.summary{font-weight:720}.stamp{font-size:.74rem;margin-top:.09rem;color:#40587b}
@container(max-width:30rem){.train{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container(max-width:24rem){header,.body,footer{padding-inline:.65rem}.car{padding-inline:.3rem}}
</style>
<section aria-labelledby="heading"><header><p class="code">Signal Atlas · Carriage occupancy</p><h2 id="heading">Carriage Crowding</h2></header>
<div class="body"><fieldset><legend>Choose an available carriage</legend><div class="train"></div></fieldset></div>
<footer role="status"><p class="summary"></p><p class="stamp"></p></footer></section>`;
  r.querySelector('header').style.setProperty('--car',`url("${new URL('./carriage-windows.webp', import.meta.url).href}")`);
  r.querySelector('.train').addEventListener('change',ev=>{
   if(this.#disabled||ev.target.type!=='radio')return;
   const previous=this.value;this.#touched=true;this.#set(ev.target.value);
   if(previous!==this.value)this.dispatchEvent(new CustomEvent('carriagechange',{bubbles:true,composed:true,detail:{id:this.value,previous}}));
  });
 }
 connectedCallback(){this.#render();}
 attributeChangedCallback(name){if(name==='default-value'&&!this.#touched)this.#set(this.getAttribute('default-value'));else this.#sync();}
 set snapshot(value){
  const used=new Set();this.#stamp=text(value?.publishedLabel);
  this.#cars=(Array.isArray(value?.carriages)?value.carriages:[]).slice(0,18).flatMap(c=>{
   const id=text(c?.id),label=text(c?.label);
   if(!id||!label||used.has(id))return [];
   used.add(id);return [{id,label,closed:c.closed===true,people:c.people,capacity:c.capacity}];
  });
  this.#render();
  this.#set(this.#touched?this.#picked:this.getAttribute('default-value'));
 }
 get value(){return this.#picked||null;}
 set value(v){this.#touched=true;this.#set(v);}
 formResetCallback(){this.#touched=false;this.#set(this.getAttribute('default-value'));}
 formDisabledCallback(disabled){this.#disabled=disabled;this.#sync();}
 formStateRestoreCallback(value){this.value=value;}
 #set(id){this.#picked=this.#cars.some(c=>c.id===id&&!c.closed)?id:'';this.#sync();}
 #render(){
  const r=this.shadowRoot,train=r.querySelector('.train');train.replaceChildren();
  for(const car of this.#cars){
   const band=crowd(car),label=el('label','car'),radio=el('input'),notes=el('span'),windows=el('div','windows'),fill=el('i','fill');
   radio.type='radio';radio.name='carriage';radio.value=car.id;
   notes.append(el('span','carword',car.label),el('span','band',band.label));
   label.dataset.band=band.key;label.style.setProperty('--load',Math.min(1,band.ratio??0));
   windows.setAttribute('aria-hidden','true');windows.append(fill);label.append(radio,notes,windows);train.append(label);
  }
  this.#sync();
 }
 #sync(){
  const r=this.shadowRoot,car=this.#cars.find(c=>c.id===this.#picked);
  for(const radio of r.querySelectorAll('input')){
   const matching=this.#cars.find(c=>c.id===radio.value);
   radio.checked=radio.value===this.#picked;radio.disabled=this.#disabled||matching?.closed===true;
  }
  this.#internals.setFormValue(this.#disabled?null:this.value);
  const missing=this.hasAttribute('required')&&!this.#disabled&&!car;
  if(missing)this.#internals.setValidity({valueMissing:true},'Choose an available carriage.',r.querySelector('input:not(:disabled)')??undefined);
  else this.#internals.setValidity({});
  const out=r.querySelector('.summary'),band=car?crowd(car):null;
  out.textContent=car?`${car.label} · ${band.label}${band.ratio===null?'':` · ${car.people} of ${car.capacity} reported occupants`}`:
   this.#cars.length?'No carriage selected.':'No carriage snapshot supplied.';
  r.querySelector('.stamp').textContent=this.#stamp||'No report timestamp supplied. This is not a reservation.';
 }
}
if(!customElements.get('atlas-carriage-crowding'))customElements.define('atlas-carriage-crowding',AtlasCarriageCrowding);
