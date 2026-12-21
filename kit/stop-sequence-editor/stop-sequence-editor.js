const asset=name=>new URL(name,import.meta.url).href;
const el=(tag,kind,text)=>{const e=document.createElement(tag);if(kind)e.className=kind;if(text)e.textContent=text;return e;};
function normalize(entries){
 const seen=new Set();
 return (Array.isArray(entries)?entries:[]).slice(0,20).flatMap(s=>{
  if(typeof s?.id!=='string'||!s.id.trim()||seen.has(s.id)||typeof s.name!=='string'||!s.name.trim())return [];
  seen.add(s.id);return [{id:s.id,name:s.name.trim()}];
 });
}
export class AtlasStopSequenceEditor extends HTMLElement{
 static formAssociated=true;
 #internals;#original=[];#stops=[];#disabled=false;#drag=null;
 constructor(){
  super();this.#internals=this.attachInternals();
  const r=this.attachShadow({mode:'open'});
  r.innerHTML=`
<style>
:host{display:block;container-type:inline-size;color:#152b56;font:500 .91rem/1.4 system-ui;--line:#9db2d3;--mono:ui-monospace,monospace}
*{box-sizing:border-box}h2,p,ol{margin:0}[hidden]{display:none!important}
section{background:#f8fbff;border:1px solid #8fa8ce;border-bottom:.3rem solid #284e97}
header{padding:.9rem 1.15rem .7rem;min-height:6.2rem;background:linear-gradient(90deg,#fdfdff 0%,#fdfdffee 43%,#fdfdff25 91%),var(--plate) center right/cover,#f9fcff;border-bottom:1px solid var(--line)}
.kicker{font:740 .68rem/1 var(--mono);text-transform:uppercase;letter-spacing:.12em;color:#425985}
h2{font:790 clamp(1.55rem,6.35cqi,2.64rem)/1.04 system-ui;letter-spacing:-.06em;margin:.37rem 0 .25rem;overflow-wrap:anywhere}
.help{font-size:.77rem;color:#3b5479}
ol{padding:.75rem 1.05rem;display:grid;gap:.4rem;list-style:none}
.row{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;gap:.28rem;align-items:center;background:#fcfdff;border:1px solid #a0b5d7;border-bottom:.17rem solid #b3c5e2;min-width:0;padding:.19rem .25rem}
.row[data-over]{outline:2px dashed #1c53b3;outline-offset:-2px}
.row[data-dragging]{background:#edf4ff}
.name{font-weight:700;overflow-wrap:anywhere}
button{display:grid;place-items:center;min-width:2.75rem;min-height:2.75rem;padding:0;border:1px solid #b7c7dd;border-radius:.17rem;background:#f4f8ff;color:#15336b;font:750 .85rem var(--mono);cursor:pointer}
button[aria-disabled="true"],button:disabled{color:#62758c;opacity:.62;cursor:default}
button:focus-visible{outline:2px solid #1b4da8;outline-offset:-2px}
.grip{touch-action:none;cursor:grab}
.grip:active{cursor:grabbing}
footer{padding:.5rem 1.15rem .66rem;border-top:1px solid var(--line);color:#365179;font:680 .77rem/1.38 system-ui}
@container(max-width:27rem){header,ol,footer{padding-inline:.65rem}}
</style>
<section aria-labelledby="label">
<header><p class="kicker">Signal Atlas · Dispatch order</p><h2 id="label">Stop Sequence Editor</h2><p class="help">Drag the numbered handle or use the arrow buttons.</p></header>
<ol aria-label="Ordered stops"></ol>
<footer role="status"></footer>
</section>`;
  r.querySelector('header').style.setProperty('--plate',`url("${asset('./dispatch-order.webp')}")`);
  const list=r.querySelector('ol');
  list.addEventListener('click',event=>{
   const button=event.target.closest('button[data-move]');
   if(!button||this.#disabled)return;
   const row=button.closest('.row'),i=this.#stops.findIndex(s=>s.id===row.dataset.id);
   this.#move(i,i+Number(button.dataset.move),button);
  });
  list.addEventListener('keydown',event=>{
   const handle=event.target.closest('.grip');
   if(!handle||this.#disabled||!['ArrowUp','ArrowDown'].includes(event.key))return;
   event.preventDefault();
   const i=this.#stops.findIndex(s=>s.id===handle.closest('.row').dataset.id);
   this.#move(i,i+(event.key==='ArrowUp'?-1:1),handle);
  });
  list.addEventListener('pointerdown',event=>{
   const handle=event.target.closest('.grip');
   if(!handle||this.#disabled||!event.isPrimary||event.button!==0)return;
   this.#drag={id:event.pointerId,start:event.clientY,handle,source:handle.closest('.row'),target:null};
   handle.setPointerCapture(event.pointerId);
  });
  list.addEventListener('pointermove',event=>{
   const drag=this.#drag;
   if(!drag||event.pointerId!==drag.id||Math.abs(event.clientY-drag.start)<6&&!drag.target)return;
   drag.source.dataset.dragging='';
   const rows=[...list.querySelectorAll('.row')];
   const target=rows.find(row=>{const b=row.getBoundingClientRect();return event.clientY>=b.top&&event.clientY<=b.bottom;})??null;
   if(drag.target)delete drag.target.dataset.over;
   drag.target=target;
   if(target&&target!==drag.source)target.dataset.over='';
  });
  list.addEventListener('pointerup',event=>{
   const drag=this.#drag;if(!drag||event.pointerId!==drag.id)return;
   const {source,target,handle}=drag;this.#cancelDrag();
   if(target&&target!==source)this.#move(
    this.#stops.findIndex(s=>s.id===source.dataset.id),this.#stops.findIndex(s=>s.id===target.dataset.id),handle);
  });
  for(const type of ['pointercancel','lostpointercapture'])list.addEventListener(type,()=>this.#cancelDrag());
 }
 #cancelDrag(){
  if(!this.#drag)return;
  delete this.#drag.source.dataset.dragging;
  if(this.#drag.target)delete this.#drag.target.dataset.over;
  this.#drag=null;
 }
 connectedCallback(){this.#render();}
 set stops(values){this.#cancelDrag();this.#original=normalize(values);this.#stops=this.#original.slice();this.#render();}
 get order(){return this.#stops.map(s=>s.id);}
 formResetCallback(){this.#cancelDrag();this.#stops=this.#original.slice();this.#render();}
 formDisabledCallback(disabled){this.#disabled=disabled;this.#cancelDrag();this.#sync();}
 #render(){
  const list=this.shadowRoot.querySelector('ol');
  list.replaceChildren();
  for(const stop of this.#stops){
   const row=el('li','row');row.dataset.id=stop.id;
   const grip=el('button','grip'),prev=el('button','prev','↑'),next=el('button','next','↓');
   for(const b of [grip,prev,next])b.type='button';
   prev.dataset.move='-1';next.dataset.move='1';
   prev.setAttribute('aria-label',`Move ${stop.name} earlier`);next.setAttribute('aria-label',`Move ${stop.name} later`);
   row.append(grip,el('span','name',stop.name),prev,next);list.append(row);
  }
  this.#sync();this.shadowRoot.querySelector('footer').textContent=this.#stops.length?`${this.#stops.length} ordered ${this.#stops.length===1?'stop':'stops'}`:'No stops to reorder.';
 }
 #sync(){
  const root=this.shadowRoot;
  [...root.querySelectorAll('.row')].forEach((row,index)=>{
   const stop=this.#stops[index],grip=row.querySelector('.grip'),prev=row.querySelector('.prev'),next=row.querySelector('.next');
   for(const c of [grip,prev,next])c.disabled=this.#disabled;
   grip.textContent=String(index+1).padStart(2,'0');grip.setAttribute('aria-label',`Reorder ${stop.name}, position ${index+1}`);
   prev.setAttribute('aria-disabled',String(index===0));next.setAttribute('aria-disabled',String(index===this.#stops.length-1));
  });
  this.#internals.setFormValue(this.#disabled||!this.#stops.length?null:JSON.stringify(this.order));
 }
 #move(from,to,focus){
  if(this.#disabled||from<0||to<0||from===to||from>=this.#stops.length||to>=this.#stops.length)return;
  const list=this.shadowRoot.querySelector('ol'),order=list.children, row=order[from],peer=order[to];
  const positions=new Map(Array.from(order,node=>[node,node.getBoundingClientRect().top]));
  const previous=this.order, [moved]=this.#stops.splice(from,1);this.#stops.splice(to,0,moved);
  list.insertBefore(row,from<to?peer.nextElementSibling:peer);
  this.#sync();focus?.focus({preventScroll:true});
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   for(const item of order){
    item.getAnimations().forEach(animation=>animation.cancel());
    const offset=positions.get(item)-item.getBoundingClientRect().top;
    if(offset)item.animate([{transform:`translateY(${offset}px)`},{transform:'translateY(0)'}],{duration:260,easing:'cubic-bezier(.25,.7,.28,1)'});
   }
  }
  this.shadowRoot.querySelector('footer').textContent=`${moved.name} moved to stop ${to+1} of ${this.#stops.length}.`;
  this.dispatchEvent(new CustomEvent('stopsequencechange',{bubbles:true,composed:true,detail:{id:moved.id,from:from+1,to:to+1,order:this.order,previous}}));
 }
}
if(!customElements.get('atlas-stop-sequence-editor'))customElements.define('atlas-stop-sequence-editor',AtlasStopSequenceEditor);
