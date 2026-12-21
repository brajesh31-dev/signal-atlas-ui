const asset=name=>new URL(name,import.meta.url).href;
const headings=['N','NE','E','SE','S','SW','W','NW'];
const wrap=n=>((n%360)+360)%360;
const cardinal=n=>headings[Math.round(n/45)%8];
export class AtlasExitCompass extends HTMLElement{
 static formAssociated=true;
 static observedAttributes=['default-exit','required'];
 #internals;#list=[];#value='';#angle=0;#disabled=false;#touched=false;
 constructor(){
  super();this.#internals=this.attachInternals();
  const r=this.attachShadow({mode:'open'});
  r.innerHTML=`
<style>
:host{display:block;container-type:inline-size;color:#173360;font:500 .91rem/1.4 system-ui;--ink:#17366b;--blue:#204ea9;--edge:#9db5d6;--mono:ui-monospace,monospace}
*{box-sizing:border-box}h2,p{margin:0}[hidden]{display:none!important}
section{border:1px solid #8faacf;background:#f9fcff;border-bottom:.26rem solid #2b52a5}
header{padding:.9rem 1.15rem .72rem;border-top:.25rem solid #2b52a5;border-bottom:1px solid var(--edge)}
.code{font:740 .68rem/1.3 var(--mono);letter-spacing:.1em;text-transform:uppercase;color:#3f5e87}
h2{font:790 clamp(1.71rem,6.7cqi,2.72rem)/1 system-ui;letter-spacing:-.068em;margin:.29rem 0 .2rem}
.inset{display:grid;grid-template-columns:minmax(10.5rem,1fr) minmax(9.5rem,1fr);gap:.78rem;padding:.72rem 1.12rem}
.plate{background:var(--tile) center/cover,#eef5ff;border:1px solid #a6bada;aspect-ratio:1}
.plate svg{display:block;width:100%;height:100%}
.track{fill:none;stroke:#668cce;stroke-width:.58;stroke-dasharray:1.5 3}
.cardinal{fill:#193e77;font:780 8px var(--mono);text-anchor:middle}
.needle{transform-origin:74px 74px;transition:transform .32s cubic-bezier(.23,.76,.24,1);fill:#2449ab}
.pivot{fill:#f9cc61;stroke:#2449ab;stroke-width:1.3}
fieldset{border:0;padding:0;margin:0;min-width:0}legend{color:#395783;font:710 .73rem var(--mono);padding:0 0 .4rem}
.options{display:grid;gap:.37rem;max-height:15rem;overflow:auto}
label{display:grid;grid-template-columns:auto minmax(0,1fr);gap:.45rem;align-items:center;min-height:2.72rem;padding:.28rem .39rem;background:#fff;border:1px solid #a6b8d6;border-radius:.15rem;cursor:pointer}
label:has(:checked){border-color:#234ea9;background:#e8f0ff}
label:has(:focus-visible){outline:2px solid #2250ad;outline-offset:-2px}
label:has(:disabled){opacity:.6;cursor:default}
input{accent-color:#2553a8;margin:0}.exit-name{font-weight:720;overflow-wrap:anywhere}.bearing{display:block;color:#365885;font:700 .69rem/1.2 var(--mono)}
footer{padding:.51rem 1.15rem .66rem;background:#edf4ff;border-top:1px solid var(--edge);overflow-wrap:anywhere}
.summary{font-weight:750}.detail{font-size:.79rem;color:#3e5880;margin-top:.14rem}
@container(max-width:30rem){.inset{grid-template-columns:minmax(0,1fr);gap:.64rem}.plate{width:min(15rem,100%);margin:auto}header,.inset,footer{padding-inline:.65rem}}
@media(prefers-reduced-motion:reduce){.needle{transition:none}}
</style>
<section aria-labelledby="heading"><header><p class="code">Signal Atlas · Wayfinding board</p><h2 id="heading">Exit Compass</h2></header>
<div class="inset">
 <div class="plate" aria-hidden="true"><svg viewBox="0 0 148 148">
  <circle class="track" cx="74" cy="74" r="44"/>
  <text class="cardinal" x="74" y="24">N</text><text class="cardinal" x="129" y="77">E</text><text class="cardinal" x="74" y="132">S</text><text class="cardinal" x="19" y="77">W</text>
  <path class="needle" d="M74 36 L82.5 76 L74 70 L65.5 76 Z"/>
  <circle class="pivot" cx="74" cy="74" r="3"/>
 </svg></div>
 <fieldset><legend>Choose a signed exit</legend><div class="options"></div></fieldset>
</div><footer role="status"><p class="summary"></p><p class="detail"></p></footer></section>`;
  r.querySelector('.plate').style.setProperty('--tile',`url("${asset('./exit-enamel.webp')}")`);
  r.querySelector('.options').addEventListener('change',event=>{
   if(this.#disabled||event.target.type!=='radio')return;
   const previous=this.value;
   this.#touched=true;this.#set(event.target.value);
   if(this.value!==previous)this.dispatchEvent(new CustomEvent('exitcompasschange',{
    detail:{id:this.value,previous,bearing:this.#list.find(x=>x.id===this.value)?.bearing??null},bubbles:true,composed:true
   }));
  });
 }
 connectedCallback(){this.#render();}
 attributeChangedCallback(name){if(name==='default-exit'&&!this.#touched)this.#set(this.getAttribute('default-exit'));else this.#sync();}
 set exits(records){
  const used=new Set();
  this.#list=(Array.isArray(records)?records:[]).slice(0,16).flatMap(exit=>{
   if(typeof exit?.id!=='string'||!exit.id.trim()||used.has(exit.id)||typeof exit.name!=='string'||!exit.name.trim()||!Number.isFinite(exit.bearing))return [];
   used.add(exit.id);return [{id:exit.id,name:exit.name.trim(),bearing:wrap(Math.round(exit.bearing)),detail:typeof exit.detail==='string'?exit.detail.trim():''}];
  });
  this.#render();
  this.#set(this.#touched?this.#value:this.getAttribute('default-exit'));
 }
 get value(){return this.#value||null;}
 set value(id){this.#touched=true;this.#set(id);}
 formResetCallback(){this.#touched=false;this.#set(this.getAttribute('default-exit'));}
 formDisabledCallback(disabled){this.#disabled=disabled;this.#sync();}
 formStateRestoreCallback(state){this.value=state;}
 #set(id){this.#value=this.#list.some(e=>e.id===id)?id:'';this.#sync();}
 #render(){
  const list=this.shadowRoot.querySelector('.options');list.replaceChildren();
  for(const exit of this.#list){
   const label=document.createElement('label'),radio=document.createElement('input'),text=document.createElement('span');
   radio.type='radio';radio.name='exit';radio.value=exit.id;
   const name=document.createElement('span'),direction=document.createElement('span');
   name.className='exit-name';name.textContent=exit.name;
   direction.className='bearing';direction.textContent=`${exit.bearing}° ${cardinal(exit.bearing)}`;
   text.append(name,direction);label.append(radio,text);list.append(label);
  }
  this.#sync();
 }
 #sync(){
  const r=this.shadowRoot,selected=this.#list.find(e=>e.id===this.#value);
  for(const input of r.querySelectorAll('input')){input.checked=input.value===this.#value;input.disabled=this.#disabled;}
  const needle=r.querySelector('.needle');
  needle.style.visibility=selected?'visible':'hidden';
  if(selected){
   this.#angle+=wrap(selected.bearing-wrap(this.#angle)+180)-180;
   needle.style.transform=`rotate(${this.#angle}deg)`;
  }
  this.#internals.setFormValue(this.#disabled?null:this.value);
  const missing=!this.#disabled&&this.hasAttribute('required')&&!selected;
  if(missing)this.#internals.setValidity({valueMissing:true},'Select a signed exit.',r.querySelector('input')??undefined);
  else this.#internals.setValidity({});
  r.querySelector('.summary').textContent=selected?`${selected.name} · ${selected.bearing}° ${cardinal(selected.bearing)}`:this.#list.length?'Choose an exit.':'No exits supplied.';
  r.querySelector('.detail').textContent=selected?selected.detail:'Directions are relative to the station plan, not your device.';
 }
}
if(!customElements.get('atlas-exit-compass'))customElements.define('atlas-exit-compass',AtlasExitCompass);
