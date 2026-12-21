const annunciator = new URL('./alert-annunciator.webp', import.meta.url).href;
const levels=['info','minor','major','critical'];
const title=s=>s[0].toUpperCase()+s.slice(1);
const clean=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
const element=(t,c,s='')=>{const e=document.createElement(t);if(c)e.className=c;if(s)e.textContent=s;return e;};
export class AtlasAlertPriority extends HTMLElement {
 static formAssociated=true;
 #form=this.attachInternals();
 #events=[];
 #initial='major';
 #value='major';
 #parts;
 #disabled=false;
 constructor(){
  super();
  const root=this.attachShadow({mode:'open'});
  root.innerHTML=`<style>
  :host{display:block;container-type:inline-size;color:#172e55;font:500 1rem/1.38 system-ui}
  *{box-sizing:border-box}h2,p{margin:0}
  .case{position:relative;isolation:isolate;background:#2a5291;border:1px solid #88a2c6;padding:clamp(.55rem,4.2cqi,1.55rem)}
  .photo{inset:0;position:absolute;width:100%;height:100%;object-fit:cover;z-index:-1}
  .board{max-width:34rem;margin:clamp(.65rem,5cqi,1.65rem) auto 0;background:#f7faff;border:1px solid #8fa4c4;
    padding:clamp(.62rem,3.5cqi,1.1rem);box-shadow:0 .55rem 1.3rem #0c2b5699}
  .plate{font:740 .65rem/1.35 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;color:#375a89}
  h2{font-size:clamp(1.25rem,5cqi,2.02rem);letter-spacing:-.054em;line-height:1.05;margin:.21rem 0 .55rem}
  fieldset{min-width:0;border:0;margin:0;padding:0}legend{font:740 .78rem system-ui;color:#264876;margin-bottom:.22rem}
  .selector{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.28rem}
  .lens{display:grid;justify-items:center;align-content:center;gap:.22rem;border:1px solid #92abc9;background:#eaf0fb;
   min-height:54px;padding:.25rem .1rem;font-size:.68rem;font-weight:750;text-align:center;cursor:pointer}
  .lens input{accent-color:#26579b;margin:0}
  .lens:has(:checked){background:#ffe9ae;border-color:#825c1d}
  .lens:has(:focus-visible){outline:2px solid #24559a;outline-offset:2px}
  .lens:has(:checked) b{animation:light .25s ease-out both}
  @keyframes light{from{transform:translateY(2px);opacity:.65}to{transform:none;opacity:1}}
  @media(prefers-reduced-motion:reduce){.lens:has(:checked) b{animation:none}}
  [role=status]{font-size:.76rem;font-weight:730;color:#33527f;margin:.48rem 0 .28rem}
  .events{list-style:none;padding:0;margin:0;display:grid;gap:.23rem}
  .event{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:start;gap:.43rem;padding:.3rem .39rem;
    background:#fff9e8;border-bottom:1px solid #aeafad;font-size:.76rem}
  .event span:last-child{overflow-wrap:anywhere}.badge{font:740 .61rem/1.35 ui-monospace,monospace;text-transform:uppercase;color:#234a7d;padding-top:.08rem}
  .event[data-level=critical]{background:#ffeac9}.note{color:#435d82;font-size:.69rem;margin-top:.37rem}
  </style><div class="case"><img class="photo" alt="" aria-hidden="true"><div class="board">
    <p class="plate">Dispatch preview · example events</p><h2>Alert priority</h2>
    <fieldset><legend>Minimum severity</legend><div class="selector"></div></fieldset>
    <p role="status"></p><ul class="events"></ul><p class="note">Only the examples at or above your threshold are shown. No alerts are sent.</p>
  </div></div>`;
  const selector=root.querySelector('.selector');
  const radios=levels.map(level=>{
   const label=element('label','lens'),input=element('input');
   input.type='radio';input.name='threshold';input.value=level;
   label.append(input,element('b','',title(level)));selector.append(label);
   input.addEventListener('input',event=>event.stopPropagation());
   input.addEventListener('change',event=>{
    event.stopPropagation();if(input.disabled||!input.checked||this.#value===level)return;
    const previous=this.#value;this.#value=level;this.#render();
    this.dispatchEvent(new CustomEvent('change',{bubbles:true,composed:true,detail:{value:level,previous}}));
   });
   return input;
  });
  this.#parts={radios,status:root.querySelector('[role=status]'),list:root.querySelector('ul')};
  root.querySelector('img').src=annunciator;this.#render();
 }
 set settings(value){
  this.#initial=levels.includes(value?.threshold)?value.threshold:'major';
  this.#events=(Array.isArray(value?.examples)?value.examples.slice(0,30):[]).flatMap(row=>{
   const heading=clean(row?.title,130),severity=row?.severity;
   return heading && levels.includes(severity)?[{heading,severity}]:[];
  });
  this.formResetCallback();
 }
 get value(){return this.#value;}
 formResetCallback(){this.#value=this.#initial;this.#render();}
 formDisabledCallback(disabled){this.#disabled=disabled;this.#render();}
 #render(){
  const {radios,status,list}=this.#parts;const min=levels.indexOf(this.#value);
  radios.forEach((input,i)=>{input.disabled=this.#disabled;input.checked=i===min;});
  const matches=this.#events.filter(e=>levels.indexOf(e.severity)>=min);
  list.replaceChildren();
  for(const e of matches){
   const item=element('li','event');item.dataset.level=e.severity;
   item.append(element('span','badge',title(e.severity)),element('span','',e.heading));list.append(item);
  }
  status.textContent=`${matches.length} of ${this.#events.length} example alerts match`;
  this.#form.setFormValue(this.value);
 }
}
if(!customElements.get('atlas-alert-priority'))customElements.define('atlas-alert-priority',AtlasAlertPriority);
