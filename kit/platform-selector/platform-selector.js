const asset=name=>new URL(name,import.meta.url).href;
const plate=asset('./boarding-edge.webp');
const zones={rear:{name:'Rear',position:'16.67%'},middle:{name:'Middle',position:'50%'},front:{name:'Front',position:'83.33%'}};
const element=(tag,klass,value)=>{const out=document.createElement(tag);if(klass)out.className=klass;if(value!==undefined)out.textContent=value;return out;};

export class AtlasPlatformSelector extends HTMLElement {
 static formAssociated=true;
 static observedAttributes=['required','default-value'];
 #internals;#list=[];#value='';#disabled=false;#touched=false;
 constructor(){
  super();this.#internals=this.attachInternals();
  const root=this.attachShadow({mode:'open'});
  root.innerHTML=`
<style>
:host{display:block;container-type:inline-size;color:#112752;font:500 .95rem/1.45 Arial,system-ui,sans-serif;--ink:#112752;--route:#1743c9;--edge:#c9d6e8;--paper:#fcfdff;--mute:#4b5e7c;--mono:ui-monospace,monospace}
*{box-sizing:border-box}
.board{background:var(--paper);border:1px solid #91abd2;border-top:.49rem solid var(--route);box-shadow:0 .65rem 1.7rem #263a6215}
header{display:flex;justify-content:space-between;align-items:center;gap:.6rem;padding:1.15rem 1.35rem .95rem;background:#f9fcff;border-bottom:1px solid var(--edge)}
h2,p{margin:0}h2{margin-top:.3rem;font:780 clamp(1.65rem,6vw,2.8rem)/.98 system-ui;letter-spacing:-.07em}
.tag{background:var(--route);color:#fff;font:770 .73rem/1 var(--mono);padding:.42rem .46rem;border-radius:.22rem}
.micro{font:700 .68rem/1.4 var(--mono);text-transform:uppercase;letter-spacing:.10em;color:var(--mute)}
.scene{padding:.82rem 1.35rem 1rem;background:#f4f7fb;border-bottom:1px solid #a6b8d2}
.guide{margin:0;background:#f1f5fa;border-bottom:1px solid #91abd2}
.photo{height:clamp(5.5rem,19cqi,8rem);background:var(--photo) center/cover,#dde8f4}
.zone-deck{position:relative;padding-top:.62rem;background:#ecf2fa;isolation:isolate}
.zone-strip{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));font:750 .67rem/1 var(--mono);color:#25395e;text-transform:uppercase;letter-spacing:.09em}
.zone-strip span{padding:.57rem .19rem;text-align:center;border-right:1px solid #a9bbd4;border-top:1px solid #a9bbd4}
.zone-strip span:last-child{border-right:0}
.zone-strip .destination{background:#fff1c0;color:#293b59}
.carriage-marker{position:absolute;inset:.14rem auto auto var(--boarding-pos,50%);width:.85rem;height:.52rem;
 transform:translateX(-50%) scale(.86);background:#264a9a;clip-path:polygon(0 0,100% 0,50% 100%);
 opacity:0;transition:left .34s cubic-bezier(.22,.75,.27,1),opacity .16s,transform .34s}
.guide[data-boarding] .carriage-marker{transform:translateX(-50%) scale(1);opacity:1}
.track:has(:checked) .track-choice{letter-spacing:.02em}
.zone-note{padding:.35rem .75rem .42rem;color:#42547b;background:#f9fbff;font-size:.74rem;border-top:1px solid #c7d4e6}
fieldset{min-width:0;margin:0;padding:0;border:0}legend{padding:0 .4rem .35rem 0}
.track-list{display:grid;gap:.66rem}
.track{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 1.25rem;align-items:center;gap:.45rem;padding:.35rem .66rem;min-height:3.2rem;color:#112752;background:#f5f9ffeb;border:1px solid #93a9ca;border-bottom:.17rem solid #a6bbd9;cursor:pointer;overflow:hidden}
.track::after{content:"";position:absolute;inset:auto 0 0;height:.16rem;background:repeating-linear-gradient(90deg,#ffe279 0 .37rem,#937945 .37rem .47rem);opacity:0;transform:scaleX(.15);transform-origin:left;transition:opacity .22s,transform .32s cubic-bezier(.2,.75,.3,1)}
.track:has(:checked){border-color:var(--route);background:#fcfdff;box-shadow:0 0 0 1px #1743c9}
.track:has(:checked)::after{opacity:1;transform:scaleX(1)}
.track:has(:focus-visible){outline:.16rem solid var(--route);outline-offset:.14rem}
.track:has(:hover):not(:has(:disabled)){background:#fff}.track:has(:disabled){cursor:default;background:#e2e9f3;color:#526781}
.track span{display:flex;gap:.46rem;align-items:center;min-width:0;overflow-wrap:anywhere}
.track b{min-width:2rem;max-width:6rem;min-height:1.65rem;display:grid;place-items:center;padding:.12rem .25rem;background:#21438c;color:white;border-radius:.15rem;font:760 .74rem var(--mono);overflow-wrap:anywhere}
.track:has(:checked) b{background:#ffdc67;color:#152c59}
.track input{margin:0;accent-color:var(--route);height:1rem;width:1rem}
footer{padding:.74rem 1.35rem;line-height:1.3}
.summary{font-weight:740}.detail{font-size:.83rem;color:var(--mute);margin-top:.17rem;overflow-wrap:anywhere}
@container(max-width:30rem){header,.scene,footer{padding-inline:.78rem}.tag{display:none}}
@media(prefers-reduced-motion:reduce){.track::after,.carriage-marker{transition:none}}
</style>
<section class="board" aria-labelledby="platform-title">
<header><div><div class="micro">Signal Atlas · 05</div><h2 id="platform-title">Platform selector</h2></div><span class="tag" aria-hidden="true">PF</span></header>
<figure class="guide">
 <div class="photo" aria-hidden="true"></div>
 <div class="zone-deck" aria-hidden="true"><span class="carriage-marker"></span>
  <div class="zone-strip"><span data-zone="rear">Rear</span><span data-zone="middle">Middle</span><span data-zone="front">Front →</span></div>
 </div>
 <figcaption class="zone-note">Boarding zones are schematic. Choose a platform for guidance.</figcaption>
</figure>
<div class="scene"><fieldset><legend class="micro">Available platforms</legend><div class="track-list"></div></fieldset></div>
<footer role="status"><p class="summary"></p><p class="detail"></p></footer>
</section>`;
  root.querySelector('.photo').style.setProperty('--photo',`url("${plate}")`);
  root.querySelector('.track-list').addEventListener('change',e=>{
   if(e.target?.localName!=='input'||e.target.type!=='radio'||this.#disabled)return;
   const next=e.target.value, previous=this.#value;
   if(this.#list.some(p=>p.id===next&&!p.closed)&&next!==previous){
    this.#touched=true;
    this.value=next;
    this.dispatchEvent(new CustomEvent('platformchange',{bubbles:true,composed:true,detail:{id:next,previous:previous||null}}));
   }
  });
 }
 connectedCallback(){this.#sync();}
 attributeChangedCallback(name){
  if (name==='default-value'&&!this.#touched)this.value=this.getAttribute('default-value');
  else this.#sync();
 }
 get value(){return this.#value;}
 set value(value){
  const id=String(value??'');this.#value=this.#list.some(p=>p.id===id&&!p.closed)?id:'';this.#sync();
 }
 set platforms(records){
  const seen=new Set();
  this.#list=(Array.isArray(records)?records:[]).slice(0,8).flatMap(p=>{
   if(!p||typeof p.id!=='string'||!p.id.trim()||seen.has(p.id))return [];
   seen.add(p.id);
   return [{id:p.id,code:String(p.code??p.id),label:String(p.label??'Platform'),guidance:String(p.guidance??''),boarding:typeof p.boarding==='string'&&Object.hasOwn(zones,p.boarding)?p.boarding:null,closed:p.closed===true}];
  });
  if(!this.#touched&&!this.#value)this.value=this.getAttribute('default-value');
  else this.value=this.#value;
  const list=this.shadowRoot.querySelector('.track-list');
  list.replaceChildren();
  for(const p of this.#list){
   const label=element('label','track'), content=element('span'), input=document.createElement('input');
   input.type='radio';input.name='platform';input.value=p.id;
   content.append(element('b','',p.code),element('span','track-choice',p.label+(p.closed?' · Closed':'')));
   label.append(content,input);list.append(label);
  }
  this.#sync();
 }
 formResetCallback(){this.#touched=false;this.value=this.getAttribute('default-value');}
 formDisabledCallback(disabled){this.#disabled=disabled;this.#sync();}
 formStateRestoreCallback(state){this.#touched=true;this.value=state;}
 #sync(){
  const root=this.shadowRoot;
  const selected=this.#list.find(p=>p.id===this.#value);
  for(const radio of root.querySelectorAll('input')){
   const p=this.#list.find(x=>x.id===radio.value);
   radio.checked=radio.value===this.#value;radio.disabled=this.#disabled||!p||p.closed;
  }
  this.#internals.setFormValue(this.#disabled?null:selected?.id??null);
  const available=this.#list.some(p=>!p.closed),required=this.hasAttribute('required');
  this.#internals.setValidity(!this.#disabled&&required&&!selected?{valueMissing:true}:{},!this.#disabled&&required&&!selected?'Choose an available platform.':'',root.querySelector('input:not(:disabled)')??undefined);
  const guide=root.querySelector('.guide'), position=selected?.boarding, zone=zones[position];
  if(zone){ guide.dataset.boarding=position; guide.style.setProperty('--boarding-pos',zone.position); }
  else { delete guide.dataset.boarding; }
  for(const slot of guide.querySelectorAll('[data-zone]'))slot.classList.toggle('destination',slot.dataset.zone===position);
  guide.querySelector('.zone-note').textContent=zone?`${zone.name} boarding zone · ${selected.label}`:selected?'No preferred boarding zone supplied.':'Boarding zones are schematic. Choose a platform for guidance.';
  root.querySelector('.summary').textContent=selected?selected.label:available?'Choose a platform':'No available platforms';
  root.querySelector('.detail').textContent=selected?selected.guidance:available?'Closed platforms cannot be selected.':'Check the station notice before boarding.';
 }
}
if(!customElements.get('atlas-platform-selector'))customElements.define('atlas-platform-selector',AtlasPlatformSelector);
