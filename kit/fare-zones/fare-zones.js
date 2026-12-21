const print = new URL('./fare-map-print.webp', import.meta.url).href;
export class AtlasFareZones extends HTMLElement{
 static formAssociated=true;
 #internals=this.attachInternals();
 #root=this.attachShadow({mode:'open'});
 #zones=[];
 #from='';
 #to='';
 #editing='from';
 #disabled=false;
 constructor(){
   super();
   this.#root.innerHTML=`<style>
   :host{display:block;color:#122d52;font:500 .88rem/1.4 system-ui}
   *{box-sizing:border-box}section{border:1px solid #a5bad7;border-radius:4px;overflow:hidden;background:#fbfcff}
   .intro{display:grid;grid-template-columns:1.2fr .8fr;background:#e7effc;border-bottom:1px solid #aec1df}
   header{padding:.74rem .86rem;border-right:1px solid #bbcee8}.eyebrow{font:720 .63rem/1.3 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.14em;color:#335985}
   h2{margin:.24rem 0 .12rem;line-height:1.05;font-size:clamp(1.8rem,5vw,2.2rem);letter-spacing:-.05em}
   figure{position:relative;margin:0;min-height:6.2rem}
   img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:55% 55%}
   fieldset{border:0;padding:.68rem .72rem .18rem;margin:0;min-inline-size:0;display:flex;gap:.34rem;flex-wrap:wrap}
   legend{float:left;width:100%;margin-bottom:.24rem;font-size:.78rem;font-weight:790}
   label{display:flex;align-items:center;gap:.33rem;min-height:44px;background:#f2f6fb;padding:.24rem .48rem;border:1px solid #ccd9e9;cursor:pointer}
   label:has(:checked){border-color:#2d5a9e;background:#e4efff;font-weight:740}input{accent-color:#174b95}
   .belt{overflow-x:auto;padding:.68rem .71rem .48rem}
   .map{list-style:none;display:flex;gap:0;margin:0;padding:0;position:relative;width:max-content;min-width:100%;justify-content:stretch}
   .map::before{content:"";position:absolute;left:.7rem;right:.7rem;top:1.52rem;height:3px;background:#a1b6d4}
   li{flex:1 0 3.8rem;isolation:isolate;position:relative}
   button{cursor:pointer;display:grid;justify-items:center;align-content:start;gap:.16rem;width:100%;min-width:0;min-height:70px;padding:.25rem .43rem;color:#183c6c;border:0;background:transparent;font:inherit}
   button:disabled{cursor:not-allowed}
   button::before{position:absolute;content:"";height:5px;left:0;right:0;top:1.45rem;background:transparent;transition:background .16s;z-index:-1}
   li.covered button::before{background:#2a5caa}
   li.range-low button::before{left:50%}li.range-high button::before{right:50%}
   .stop{display:grid;place-items:center;min-width:2.62rem;height:2.62rem;border-radius:50%;border:2px solid #7d9ac1;background:#f6f9ff;color:#173b72;font:780 .74rem/1.2 ui-monospace,monospace}
   .covered .stop{background:#e5effe;border-color:#245a9f}
   [aria-pressed=true] .stop{background:#174789;color:#fff;border-color:#174789}
   button:focus-visible,input:focus-visible{outline:2px solid #1d56a3;outline-offset:2px}
   .meaning{font-size:.71rem;max-width:9rem;overflow-wrap:anywhere}
   output{display:block;min-height:2.45rem;border-top:1px solid #c5d4e6;padding:.55rem .78rem;background:#e9f1fc;font-weight:670}
   @media(prefers-reduced-motion:reduce){button::before{transition:none}}
   </style>
   <section aria-label="Fare zone selection"><div class="intro"><header><span class="eyebrow">Local fare map</span><h2>Fare zones</h2></header><figure><img alt="" src="${print}" width="780" height="520"></figure></div>
   <fieldset><legend>Which endpoint are you changing?</legend>
    <label><input type="radio" name="editing" value="from" checked>Start zone</label>
    <label><input type="radio" name="editing" value="to">End zone</label>
   </fieldset><div class="belt"><ol class="map" aria-label="Fare zone schematic"></ol></div><output aria-live="polite"></output></section>`;
   this.#root.querySelector('fieldset').addEventListener('change',e=>{this.#editing=e.target.value;this.#render();});
   const list=this.#root.querySelector('.map');
   list.addEventListener('click',e=>{
     const b=e.target.closest('button[data-zone]');
     if(!b||b.disabled)return;
     const previous=this.value,start=this.#editing==='from'?b.dataset.zone:this.#from,end=this.#editing==='to'?b.dataset.zone:this.#to;
     this.value={from:start,to:end};
     if(previous.from!==this.#from||previous.to!==this.#to)this.dispatchEvent(new CustomEvent('change',{bubbles:true,composed:true,detail:{value:this.value,previous}}));
     [...list.querySelectorAll('button')].find(n=>n.dataset.zone===b.dataset.zone)?.focus({preventScroll:true});
   });
   list.addEventListener('keydown',e=>{
     if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)||!e.target.matches('button'))return;
     const buttons=[...list.querySelectorAll('button:not(:disabled)')],i=buttons.indexOf(e.target);
     if(i<0)return;
     e.preventDefault();
     const n=e.key==='Home'?0:e.key==='End'?buttons.length-1:i+(e.key==='ArrowLeft'?-1:1);
     buttons[n]?.focus();
   });
 }
 connectedCallback(){this.#render();}
 get value(){return {from:this.#from,to:this.#to};}
 set value(pair){
   this.#from=this.#zones.some(z=>z.id===pair?.from)?pair.from:'';
   this.#to=this.#zones.some(z=>z.id===pair?.to)?pair.to:'';
   this.#render();
 }
 set zones(data){
   const first=this.#zones.length===0,seen=new Set();
   this.#zones=(Array.isArray(data)?data:[]).flatMap(z=>{
     if(typeof z?.id!=='string'||!z.id.trim()||seen.has(z.id)||typeof z.name!=='string'||!z.name.trim())return [];
     seen.add(z.id);return [{id:z.id,name:z.name,mark:typeof z.mark==='string'&&z.mark.trim()?z.mark:z.id}];
   });
   if(first&&this.#zones.length)this.formResetCallback();
   else this.value=this.value;
 }
 formResetCallback(){this.#editing='from';this.value={from:this.getAttribute('default-from'),to:this.getAttribute('default-to')};}
 formDisabledCallback(disabled){this.#disabled=disabled;this.#render();}
 formStateRestoreCallback(value){try{this.value=JSON.parse(value);}catch{this.value=null;}}
 #render(){
   const select=s=>this.#root.querySelector(s);
   select('fieldset').disabled=this.#disabled||this.#zones.length===0;
   this.#root.querySelectorAll('input').forEach(i=>i.checked=i.value===this.#editing);
   const a=this.#zones.findIndex(z=>z.id===this.#from),b=this.#zones.findIndex(z=>z.id===this.#to),both=a>=0&&b>=0;
   const lo=Math.min(a,b),hi=Math.max(a,b);
   const rows=this.#zones.map((z,index)=>{
     const li=document.createElement('li'),btn=document.createElement('button'),mark=document.createElement('span'),name=document.createElement('span');
     const tags=[z.id===this.#from?'start':null,z.id===this.#to?'end':null].filter(Boolean);
     li.classList.toggle('covered',both&&index>=lo&&index<=hi);
     li.classList.toggle('range-low',both&&index===lo);li.classList.toggle('range-high',both&&index===hi);
     btn.type='button';btn.disabled=this.#disabled;btn.dataset.zone=z.id;btn.setAttribute('aria-pressed',String(z.id===(this.#editing==='from'?this.#from:this.#to)));
     btn.setAttribute('aria-label',`${z.name}${tags.length?', '+tags.join(' and '):''}`);
     mark.className='stop';mark.textContent=z.mark;name.className='meaning';name.textContent=z.name;btn.append(mark,name);li.append(btn);return li;
   });
   const belt=select('.belt'),scroll=belt.scrollLeft;
   select('.map').replaceChildren(...rows);belt.scrollLeft=scroll;
   this.#internals.setFormValue(!this.#disabled&&both?JSON.stringify(this.value):null);
   const total=hi-lo+1;
   select('output').textContent=both?`${this.#zones[a].name} to ${this.#zones[b].name} · ${total} ${total===1?'zone':'zones'} on this schematic.`:this.#zones.length?'Choose both endpoints; they may be in the same zone.':'No fare zones reported.';
 }
}
if(!customElements.get('atlas-fare-zones'))customElements.define('atlas-fare-zones',AtlasFareZones);
