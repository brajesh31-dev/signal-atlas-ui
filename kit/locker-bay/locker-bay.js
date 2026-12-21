const photo = new URL('./enamel-lockers.webp', import.meta.url).href;
const sizeLabels={small:'Small',medium:'Medium',large:'Large'};
const sizeOrder=['small','medium','large'];
export class AtlasLockerBay extends HTMLElement{
 static formAssociated=true;
 #internals=this.attachInternals();
 #root=this.attachShadow({mode:'open'});
 #slots=[];
 #size='small';
 #value='';
 #disabled=false;
 constructor(){
   super();
   this.#root.innerHTML=`<style>
   :host{display:block;color:#132d52;font:510 .88rem/1.35 system-ui}
   *{box-sizing:border-box}section{border:1px solid #a1b6d5;background:#f6f9fe;overflow:hidden;border-radius:4px}
   header{position:relative;isolation:isolate;padding:.92rem 1rem;min-height:7.25rem;display:grid;align-content:end}
   header img{position:absolute;width:100%;height:100%;object-fit:cover;object-position:50% 53%;inset:0;z-index:-1}
   h2{margin:0;justify-self:start;background:#123b76;color:#fff;padding:.35rem .55rem;box-shadow:3px 3px #eed485;font-size:1.48rem;letter-spacing:-.048em}
   .console{display:grid;grid-template-columns:minmax(9.8rem,.65fr) minmax(0,1.35fr)}
   fieldset{background:#edf3fc;border:0;border-right:1px solid #c2d1e8;min-width:0;margin:0;position:relative;padding:2.05rem .68rem .78rem}
   legend{position:absolute;inset:.62rem .68rem auto;font-weight:780}
   label{display:flex;min-height:44px;align-items:center;gap:.42rem;padding:.25rem .4rem}
   label:has(:checked){background:#d8e8ff;font-weight:720}
   input{accent-color:#1c4d93}
   .cabinet{padding:.62rem;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.42rem}
   button{min-width:0;perspective:280px;background:#203b5c;border:1px solid #92abcd;position:relative;padding:0;min-height:73px;border-radius:3px;isolation:isolate;cursor:pointer;color:#112852;font:inherit;text-align:left}
   .door{position:absolute;inset:0;border:2px solid #b7cae6;background:linear-gradient(135deg,#edf5ff,#d9e7f9);transform-origin:left center;transition:transform .24s ease-out,background .12s;z-index:-1}
   .door::after{content:"";position:absolute;right:.48rem;top:.53rem;width:.57rem;height:.89rem;border-radius:2px;border:1px solid #7690b0;background:#a8b9cc;box-shadow:1px 1px #f4fbff}
   button[aria-pressed=true] .door{transform:rotateY(-46deg);background:#b9d7ff}
   button[aria-pressed=true]{color:#fff}
   button[aria-pressed=true] .label-chip{background:#12325e;color:#fff;box-shadow:inset 0 0 0 1px #90a8c6}button[aria-pressed=true] .small{color:#f0f5ff}
   button:disabled{color:#2d4260;cursor:not-allowed}
   button:disabled .door{background:#ebf0f5;border-color:#dae1ec}
   button:focus-visible,input:focus-visible{outline:2px solid #184b96;outline-offset:2px}
   .label-chip{display:inline-block;max-width:calc(100% - .13rem);border-radius:2px;padding:.11rem 0}.id,.small{position:relative;z-index:1;padding-inline:.31rem}
   .id{font:780 .82rem/1.2 ui-monospace,monospace;display:block;margin-bottom:.12rem;overflow-wrap:anywhere}
   .small{display:block;color:#334f74;font-weight:650;font-size:.67rem;overflow-wrap:anywhere}
   output{display:block;min-height:2.3rem;border-top:1px solid #c5d4e9;padding:.55rem .75rem;font-size:.8rem;background:#edf3fc}
   @media(max-width:32rem){.console{grid-template-columns:1fr}fieldset{display:flex;flex-wrap:wrap;border-right:0;border-bottom:1px solid #c2d1e8;padding-bottom:.35rem}button{min-height:70px}}
   @media(prefers-reduced-motion:reduce){.door{transition:none}}
   </style><section aria-label="Luggage locker bay"><header><img src="${photo}" alt="" width="780" height="520"><h2>Locker bay</h2></header>
   <div class="console"><fieldset><legend>Minimum size</legend>
    <label><input type="radio" name="size" value="small" checked>Small</label>
    <label><input type="radio" name="size" value="medium">Medium</label>
    <label><input type="radio" name="size" value="large">Large</label>
   </fieldset><div class="cabinet" role="group" aria-label="Locker map"></div></div><output aria-live="polite"></output></section>`;
   this.#root.querySelector('fieldset').addEventListener('change',e=>{
     this.#size=e.target.value;
     if(this.#value&&!this.#canUse(this.#slots.find(s=>s.id===this.#value)))this.#choose('');
     else this.#render();
   });
   const map=this.#root.querySelector('.cabinet');
   map.addEventListener('click',e=>{
     const button=e.target.closest('button');
     if(!button||button.disabled)return;
     this.#choose(button.dataset.slot===this.#value?'':button.dataset.slot);
     [...map.querySelectorAll('button')].find(b=>b.dataset.slot===button.dataset.slot)?.focus();
   });
   map.addEventListener('keydown',e=>{
     const offsets={ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3},offset=offsets[e.key];
     if(!offset||e.altKey||e.ctrlKey||e.metaKey||!e.target.matches('button'))return;
     const items=[...map.querySelectorAll('button')],i=items.indexOf(e.target);
     if(i<0)return;
     e.preventDefault();
     for(let n=i+offset;n>=0&&n<items.length;n+=offset){
       if(Math.abs(offset)===1&&Math.floor(n/3)!==Math.floor(i/3))break;
       if(!items[n].disabled){items[n].focus();break;}
     }
   });
 }
 connectedCallback(){this.formResetCallback();}
 #canUse(s){return s?.state==='open'&&sizeOrder.indexOf(s.size)>=sizeOrder.indexOf(this.#size);}
 get value(){return this.#value;}
 set value(id){this.#value=this.#canUse(this.#slots.find(s=>s.id===id))?id:'';this.#render();}
 set lockers(data){
   const ids=new Set();
   this.#slots=(Array.isArray(data)?data:[]).flatMap(s=>{
     if(typeof s?.id!=='string'||!s.id.trim()||ids.has(s.id)||!Object.hasOwn(sizeLabels,s.size))return [];
     ids.add(s.id);return [{id:s.id,size:s.size,state:['open','occupied','out-of-service'].includes(s.state)?s.state:'unknown'}];
   });
   this.value=this.#value;
 }
 formDisabledCallback(disabled){this.#disabled=disabled;this.#render();}
 formResetCallback(){
   const size=this.getAttribute('default-size');
   this.#size=Object.hasOwn(sizeLabels,size)?size:'small';
   this.value=this.getAttribute('default-value');
 }
 formStateRestoreCallback(value){this.value=value;}
 #choose(id){
   const previous=this.#value;
   this.value=id;
   if(this.#value!==previous)this.dispatchEvent(new CustomEvent('change',{bubbles:true,composed:true,detail:{value:this.#value,previous,minimumSize:this.#size}}));
 }
 #render(){
   const select=s=>this.#root.querySelector(s);
   select('fieldset').disabled=this.#disabled;
   this.#root.querySelectorAll('input').forEach(i=>i.checked=i.value===this.#size);
   const doors=this.#slots.map(s=>{
     const b=document.createElement('button'),face=document.createElement('span'),id=document.createElement('span'),state=document.createElement('span'),chip=document.createElement('span'),pressed=this.#value===s.id;
     const reason=s.state==='occupied'?'Occupied':s.state==='out-of-service'?'Out of service':s.state==='unknown'?'Not confirmed':this.#canUse(s)?'Available':'Too small';
     b.type='button';b.disabled=this.#disabled||!this.#canUse(s);b.dataset.slot=s.id;
     b.setAttribute('aria-pressed',String(pressed));b.setAttribute('aria-label',`Locker ${s.id}, ${sizeLabels[s.size]}, ${reason}`);
     face.className='door';face.setAttribute('aria-hidden','true');id.className='id';id.textContent=s.id+' · '+sizeLabels[s.size];state.className='small';state.textContent=pressed?'Selected':reason;chip.className='label-chip';chip.append(id,state);
     b.append(face,chip);return b;
   });
   select('.cabinet').replaceChildren(...doors);
   this.#internals.setFormValue(!this.#disabled&&this.#value?this.#value:null);
   select('output').textContent=this.#value?`Locker ${this.#value} selected. No rental made.`:this.#slots.some(s=>this.#canUse(s))?'Choose an available locker at or above your minimum size.':'No matching available lockers reported.';
 }
}
if(!customElements.get('atlas-locker-bay'))customElements.define('atlas-locker-bay',AtlasLockerBay);
