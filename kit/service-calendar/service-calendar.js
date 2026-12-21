const asset=name=>new URL(name,import.meta.url).href;
const MIN='1900-01',MAX='2099-12';
const statusLabel={normal:'Regular service',reduced:'Reduced service',closed:'No service'};
const monthName=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
const dateName=new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const at=date=>new Date(date+'T00:00:00Z');
const dayString=d=>d.toISOString().slice(0,10);
const monthOk=v=>typeof v==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(v)&&v>=MIN&&v<=MAX;
const dayOk=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&monthOk(v.slice(0,7))&&Number.isFinite(at(v).getTime())&&dayString(at(v))===v;
function offsetDate(value,days){const d=at(value);d.setUTCDate(d.getUTCDate()+days);return dayString(d);}
function offsetMonth(value,months){const d=at(value+'-01');d.setUTCMonth(d.getUTCMonth()+months);return dayString(d).slice(0,7);}
export class AtlasServiceCalendar extends HTMLElement{
 static observedAttributes=['month'];
 #month=new Date().toISOString().slice(0,7);#days=new Map();#selected=null;#focusDay=null;
 constructor(){
  super();
  const r=this.attachShadow({mode:'open'});
  r.innerHTML=`
<style>
:host{display:block;container-type:inline-size;color:#142d5b;font:500 .9rem/1.4 system-ui;--edge:#a7bad9;--blue:#234aa4;--mono:ui-monospace,monospace}
*{box-sizing:border-box}h2,p{margin:0}
section{background:#fbfdff;border:1px solid #8fa9cf;border-top:.28rem solid #284e9b}
header{padding:.95rem 1.12rem .78rem;background:linear-gradient(90deg,#fcfdff 2%,#fcfdffea 41%,#fcfdff26 92%),var(--bulletin) center right/cover,#f8fbff;border-bottom:1px solid var(--edge)}
.kicker{font:740 .68rem/1.2 var(--mono);letter-spacing:.11em;text-transform:uppercase;color:#385785}
h2{font:790 clamp(1.65rem,6.7cqi,2.55rem)/1 system-ui;letter-spacing:-.068em;margin:.24rem 0}
.content{padding:.7rem .9rem .64rem}
nav{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:.4rem;margin-bottom:.46rem}
.month{font:750 clamp(.94rem,4.1cqi,1.19rem)/1.1 system-ui;text-align:center}
button{color:#1a3668;min-height:2.75rem;font:720 .79rem/1 var(--mono);background:#f4f8ff;border:1px solid #b0c0db;border-radius:.14rem;cursor:pointer}
nav button{min-width:2.75rem;padding:.15rem .29rem}
button:focus-visible{outline:2px solid #2351b4;outline-offset:-3px}
button:disabled{opacity:.5;cursor:default}
.legend{display:flex;gap:.5rem;flex-wrap:wrap;font-size:.73rem;margin:.52rem 0 .05rem;color:#395379}
.legend span{display:inline-flex;align-items:center;gap:.21rem}
.dot{display:inline-block;width:.45rem;height:.45rem;border-radius:50%;background:#2d56a0}
.dot.reduced{background:#b57303}.dot.closed{background:#9b3852}
.week,.days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:.15rem}
.week span{text-align:center;font:680 .7rem/1.35 var(--mono);color:#38537c;padding-bottom:.18rem}
.day{position:relative;display:grid;place-items:center;width:100%;padding:.13rem;background:#fff}
.day:hover{background:#e9f1ff}.day[aria-pressed=true]{border-color:var(--blue);background:#e0ebff}
.day .dot{position:absolute;bottom:.19rem;width:.34rem;height:.34rem}
.day[data-service=closed]{background:#f7eef3}.day[data-service=reduced]{background:#fdf6e4}.day[data-service=normal]{background:#f1f6ff}
.day[aria-pressed=true]{box-shadow:inset 0 0 0 1px var(--blue)}
footer{padding:.53rem 1.12rem .68rem;background:#eef4ff;border-top:1px solid var(--edge);color:#203e72;overflow-wrap:anywhere}
.info{font-weight:730}.detail{font-size:.8rem;margin-top:.13rem;color:#3e5676}
@container(max-width:25rem){header,footer,.content{padding-inline:.62rem}nav button{font-size:.69rem}.week span{font-size:.63rem}.day{min-height:2.65rem}}
</style>
<section aria-labelledby="title">
<header><p class="kicker">Signal Atlas · Service bulletin</p><h2 id="title">Service Calendar</h2></header>
<div class="content">
<nav aria-label="Change calendar month"><button class="previous" type="button" aria-label="Previous month">←</button><p class="month" role="status"></p><button class="next" type="button" aria-label="Next month">→</button></nav>
<div class="week" aria-hidden="true"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>
<div class="days" role="group" aria-label="Calendar dates"></div>
<p class="legend"><span><i aria-hidden="true" class="dot"></i>Regular</span><span><i aria-hidden="true" class="dot reduced"></i>Reduced</span><span><i aria-hidden="true" class="dot closed"></i>No service</span></p>
</div>
<footer role="status"><p class="info"></p><p class="detail"></p></footer>
</section>`;
  r.querySelector('header').style.setProperty('--bulletin',`url("${asset('./service-bulletin.webp')}")`);
  r.querySelector('.previous').addEventListener('click',()=>this.#go(-1));
  r.querySelector('.next').addEventListener('click',()=>this.#go(1));
  r.querySelector('.days').addEventListener('focusin',event=>{
   if(event.target.dataset.date){this.#focusDay=event.target.dataset.date;this.#sync();}
  });
  r.querySelector('.days').addEventListener('click',event=>{
   const button=event.target.closest('button[data-date]');if(!button)return;
   const date=button.dataset.date,previous=this.#selected;
   this.#selected=date;this.#focusDay=date;this.#sync();
   if(previous!==date)this.dispatchEvent(new CustomEvent('servicedaychange',{bubbles:true,composed:true,detail:{date,previous,status:this.#days.get(date)?.status??null}}));
  });
  r.querySelector('.days').addEventListener('keydown',event=>{
   const d=event.target.dataset.date;
   const dx={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
   if(!d||!Object.hasOwn(dx,event.key))return;
   event.preventDefault();const next=offsetDate(d,dx[event.key]);if(!dayOk(next))return;
   this.#focusDay=next;
   const month=next.slice(0,7);
   if(month!==this.#month){this.#month=month;this.#render();}
   else this.#sync();
   [...r.querySelectorAll('.day')].find(button=>button.dataset.date===next)?.focus();
  });
 }
 connectedCallback(){this.#render();}
 attributeChangedCallback(name,old,value){if(monthOk(value)){this.#month=value;this.#focusDay=null;this.#render();}}
 set serviceDays(records){
  const data=new Map();
  for(const record of Array.isArray(records)?records.slice(0,400):[]){
   if(!dayOk(record?.date)||data.has(record.date)||!Object.hasOwn(statusLabel,record.status))continue;
   data.set(record.date,{status:record.status,detail:typeof record.detail==='string'?record.detail.trim():''});
  }
  this.#days=data;this.#render();
 }
 get selectedDate(){return this.#selected;}
 #go(delta){
  const next=offsetMonth(this.#month,delta);
  if(!monthOk(next))return;
  const active=this.shadowRoot.activeElement;
  this.#month=next;this.#focusDay=null;this.#render();
  if(active?.disabled)this.shadowRoot.querySelector(delta<0?'.next':'.previous').focus();
 }
 #render(){
  const r=this.shadowRoot,start=this.#month+'-01',list=r.querySelector('.days');
  r.querySelector('.month').textContent=monthName.format(at(start));
  r.querySelector('.previous').disabled=this.#month===MIN;r.querySelector('.next').disabled=this.#month===MAX;
  list.replaceChildren();
  const blanks=(at(start).getUTCDay()+6)%7;
  for(let i=0;i<blanks;i++){const p=document.createElement('span');p.setAttribute('aria-hidden','true');list.append(p);}
  for(let current=start;current.startsWith(this.#month+'-');current=offsetDate(current,1)){
   const b=document.createElement('button'),record=this.#days.get(current);
   b.type='button';b.className='day';b.dataset.date=current;b.textContent=String(Number(current.slice(8)));
   b.setAttribute('aria-label',`${dateName.format(at(current))}: ${record?statusLabel[record.status]:'No status supplied'}`);
   if(record){
    b.dataset.service=record.status;const dot=document.createElement('i');dot.className='dot '+record.status;dot.setAttribute('aria-hidden','true');b.append(dot);
   }
   list.append(b);
  }
  this.#sync();
 }
 #sync(){
  const r=this.shadowRoot,shown=value=>value?.startsWith(this.#month+'-');
  const focus=shown(this.#focusDay)?this.#focusDay:shown(this.#selected)?this.#selected:this.#month+'-01';
  for(const b of r.querySelectorAll('.day')){b.tabIndex=b.dataset.date===focus?0:-1;b.setAttribute('aria-pressed',String(b.dataset.date===this.#selected));}
  const selected=shown(this.#selected)?this.#selected:null,record=this.#days.get(selected);
  const info=selected?`${dateName.format(at(selected))} · ${record?statusLabel[record.status]:'No status supplied'}`:'Choose a date to inspect service.';
  const detail=record?.detail??(selected?'Missing information does not mean there is no service.':'');
  for(const [selector,value] of [['.info',info],['.detail',detail]]){
   const node=r.querySelector(selector);if(node.textContent!==value)node.textContent=value;
  }
 }
}
if(!customElements.get('atlas-service-calendar'))customElements.define('atlas-service-calendar',AtlasServiceCalendar);
