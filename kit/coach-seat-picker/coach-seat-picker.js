const letter=['A','B','C','D'];
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
export class AtlasCoachSeatPicker extends HTMLElement{
 static formAssociated=true;
 static observedAttributes=['default-seat','required'];
 #internals;#seats=[];#value='';#focus='';#disabled=false;#touched=false;
 constructor(){
  super();this.#internals=this.attachInternals();const r=this.attachShadow({mode:'open'});
  r.innerHTML=`
<style>
:host{display:block;container-type:inline-size;font:500 .9rem/1.4 system-ui;color:#16335e;--line:#a8bddd;--blue:#254da8;--mono:ui-monospace,monospace}
*{box-sizing:border-box}h2,p{margin:0}
section{border:1px solid #90a9cf;border-top:.26rem solid #2850a5;background:#fafcff}
header{padding:.83rem 1.12rem .68rem;background:linear-gradient(90deg,#fcfdff 3%,#fcfdffed 42%,#fcfdff33 94%),var(--coat) center right/cover,#fbfdff;border-bottom:1px solid var(--line)}
.code{font:725 .68rem/1.25 var(--mono);text-transform:uppercase;letter-spacing:.11em;color:#385981}
h2{font:790 clamp(1.58rem,6.55cqi,2.61rem)/1.04 system-ui;letter-spacing:-.062em;margin:.28rem 0 .15rem}
.interior{padding:.6rem 1.1rem .73rem}
.plan{width:min(100%,26rem);margin:auto;border:1px solid #abbfdc;border-radius:.6rem .6rem .25rem .25rem;background:#eaf2ff;padding:.54rem;max-height:19rem;overflow:auto}
.row,.labels{display:grid;grid-template-columns:1.3rem repeat(2,minmax(0,1fr)) .45rem repeat(2,minmax(0,1fr));gap:.25rem;align-items:center;margin:.21rem 0}
.index,.axis{text-align:center;color:#345783;font:680 .69rem/1.2 var(--mono)}
.axis:nth-child(4){grid-column:5}
.axis:nth-child(5){grid-column:6}
.seat{min-width:0;min-height:2.7rem;border:1px solid #93abd1;border-bottom:.17rem solid #acc0dc;border-radius:.26rem .26rem .13rem .13rem;background:#f8fbff;color:#1b3f79;font:760 .81rem var(--mono);cursor:pointer;padding:0}
.seat:focus-visible{outline:2px solid #2050aa;outline-offset:1px}
.seat:disabled{background:#dce6f3;color:#536986;cursor:default;border-color:#bdcce1}
.seat[aria-pressed=true]{background:#2251b2;color:white;border-color:#234a93}
.seat[data-accessible]:not(:disabled):not([aria-pressed=true]){background:#fff0be}
.legend{width:min(100%,26rem);margin:.4rem auto 0;color:#405b83;font-size:.74rem}
footer{padding:.5rem 1.12rem .6rem;background:#edf4ff;border-top:1px solid var(--line);color:#274575;font-size:.8rem}
@container(max-width:26rem){header,.interior,footer{padding-inline:.66rem}.plan{padding:.42rem}.row,.labels{gap:.2rem}}
</style>
<section aria-labelledby="heading"><header><p class="code">Signal Atlas · Seating plan</p><h2 id="heading">Coach Seat Picker</h2></header>
<div class="interior"><div class="plan" role="group" aria-label="Coach seating plan">
 <div class="labels" aria-hidden="true"><span></span><span class="axis">A</span><span class="axis">B</span><span class="axis">C</span><span class="axis">D</span></div>
 <div class="seats"></div></div><p class="legend">Arrow keys move between available seats. Gold marks a reported accessible seat.</p></div>
<footer role="status"></footer></section>`;
  r.querySelector('header').style.setProperty('--coat',`url("${new URL('./coach-moquette.webp', import.meta.url).href}")`);
  const plan=r.querySelector('.plan');
  plan.addEventListener('focusin',ev=>{const id=ev.target.dataset.seat;if(id){this.#focus=id;this.#sync();}});
  plan.addEventListener('click',ev=>{
   const button=ev.target.closest('button[data-seat]');if(!button||this.#disabled||button.disabled)return;
   const previous=this.value;this.#touched=true;this.#focus=button.dataset.seat;this.#set(this.#focus);
   if(this.value!==previous)this.dispatchEvent(new CustomEvent('coachseatchange',{bubbles:true,composed:true,detail:{id:this.value,previous}}));
  });
  plan.addEventListener('keydown',ev=>{
   const from=this.#seats.find(s=>s.id===ev.target.dataset.seat);
   if(!from||this.#disabled||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(ev.key))return;
   ev.preventDefault();const options=this.#seats.filter(s=>!s.closed);
   const horizontal=ev.key==='ArrowLeft'||ev.key==='ArrowRight',delta=ev.key==='ArrowLeft'||ev.key==='ArrowUp'?-1:1;
   const line=options.filter(s=>horizontal?s.row===from.row:s.col===from.col);
   const list=ev.key==='Home'||ev.key==='End'?options:line;
   const index=ev.key==='Home'?0:ev.key==='End'?list.length-1:list.findIndex(s=>s.id===from.id)+delta;
   const next=list[index];if(!next)return;
   this.#focus=next.id;this.#sync();[...plan.querySelectorAll('button')].find(b=>b.dataset.seat===next.id)?.focus();
  });
 }
 connectedCallback(){this.#render();}
 attributeChangedCallback(name){if(name==='default-seat'&&!this.#touched){this.#focus='';this.#set(this.getAttribute('default-seat'));}else this.#sync();}
 set seats(entries){
  const used=new Set(),positions=new Set();
  this.#seats=(Array.isArray(entries)?entries:[]).slice(0,128).flatMap(seat=>{
   const id=typeof seat?.id==='string'?seat.id.trim():'',row=seat?.row,col=letter.indexOf(seat?.location);
   const pos=`${row}:${col}`;
   if(!id||used.has(id)||positions.has(pos)||!Number.isInteger(row)||row<1||row>32||col<0)return [];
   used.add(id);positions.add(pos);return [{id,row,col,closed:seat.closed===true,accessible:seat.accessible===true}];
  }).sort((a,b)=>a.row-b.row||a.col-b.col);
  this.#render();this.#set(this.#touched?this.#value:this.getAttribute('default-seat'));
 }
 get value(){return this.#value||null;}
 set value(id){this.#touched=true;this.#set(id);}
 formResetCallback(){this.#touched=false;this.#focus='';this.#set(this.getAttribute('default-seat'));}
 formDisabledCallback(disabled){this.#disabled=disabled;this.#sync();}
 formStateRestoreCallback(state){this.value=state;}
 #set(id){this.#value=this.#seats.some(s=>s.id===id&&!s.closed)?id:'';this.#sync();}
 #render(){
  const plan=this.shadowRoot.querySelector('.seats');plan.replaceChildren();
  const rows=new Map();
  for(const seat of this.#seats){
   if(!rows.has(seat.row)){const row=el('div','row'),index=el('span','index',String(seat.row));index.style.gridColumn='1';row.append(index);rows.set(seat.row,row);plan.append(row);}
   const title=String(seat.row)+letter[seat.col],button=el('button','seat',title);
   button.type='button';button.dataset.seat=seat.id;button.toggleAttribute('data-accessible',seat.accessible);
   button.style.gridColumn=String(seat.col+(seat.col<2?2:3));
   button.setAttribute('aria-label',`Seat ${title}${seat.closed?', unavailable':seat.accessible?', reported accessible':''}`);
   rows.get(seat.row).append(button);
  }
  this.#sync();
 }
 #sync(){
  const r=this.shadowRoot,selected=this.#seats.find(s=>s.id===this.#value);
  const focus=this.#seats.some(s=>s.id===this.#focus&&!s.closed)?this.#focus:selected?.id??this.#seats.find(s=>!s.closed)?.id;
  for(const b of r.querySelectorAll('button')){
   const seat=this.#seats.find(s=>s.id===b.dataset.seat);
   b.disabled=this.#disabled||seat?.closed===true;b.tabIndex=!b.disabled&&b.dataset.seat===focus?0:-1;
   b.setAttribute('aria-pressed',String(b.dataset.seat===this.#value));
  }
  this.#internals.setFormValue(this.#disabled?null:this.value);
  const missing=!this.#disabled&&this.hasAttribute('required')&&!selected;
  if(missing)this.#internals.setValidity({valueMissing:true},'Choose an available seat.',r.querySelector('button:not(:disabled)')??undefined);
  else this.#internals.setValidity({});
  const count=this.#seats.filter(s=>!s.closed).length;
  r.querySelector('footer').textContent=selected?`Seat ${selected.row}${letter[selected.col]} selected. No reservation made.`:
   count?`${count} selectable ${count===1?'seat':'seats'} on this plan. No reservation made.`:'No available seats supplied.';
 }
}
if(!customElements.get('atlas-coach-seat-picker'))customElements.define('atlas-coach-seat-picker',AtlasCoachSeatPicker);
