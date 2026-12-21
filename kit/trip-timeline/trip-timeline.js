const asset=name=>new URL(name,import.meta.url).href;
const pad=n=>String(n).padStart(2,'0');
const time=n=>`${pad(Math.floor(n/60)%24)}:${pad(n%60)}${n>=1440?' +1 day':''}`;
const minute=n=>Number.isInteger(n)&&n>=0&&n<2880;
function make(name,text,kind){
 const node=document.createElement(name);if(text!==undefined)node.textContent=text;if(kind)node.className=kind;return node;
}
function clean(records){
 const result=[],used=new Set();let earliest=0;
 for(const entry of Array.isArray(records)?records.slice(0,32):[]){
  if(typeof entry?.id!=='string'||!entry.id.trim()||used.has(entry.id)||typeof entry.label!=='string'||!entry.label.trim()||!minute(entry.arrival)||entry.arrival<earliest)continue;
  const dep=entry.departure??entry.arrival;
  if(!minute(dep)||dep<entry.arrival)continue;
  used.add(entry.id);earliest=dep;
  result.push({id:entry.id,label:entry.label.trim(),arrival:entry.arrival,departure:dep,detail:typeof entry.detail==='string'?entry.detail.trim():'',mode:typeof entry.mode==='string'?entry.mode.trim():''});
 }
 return result;
}
export class AtlasTripTimeline extends HTMLElement{
 #stops=[];#active=0;
 constructor(){
  super();const shadow=this.attachShadow({mode:'open'});
  shadow.innerHTML=`
<style>
:host{display:block;container-type:inline-size;color:#142954;font:500 .91rem/1.42 system-ui;--ink:#183669;--blue:#234db5;--line:#b6c5df;--paper:#fbfdff;--muted:#4f6384;--mono:ui-monospace,monospace}
*{box-sizing:border-box}[hidden]{display:none!important}h2,p,ol{margin:0}
section{background:var(--paper);border:1px solid #93a9cd;border-bottom:.28rem solid #234588}
header{min-height:6.7rem;padding:1rem 1.23rem;background:linear-gradient(90deg,#fcfdff 14%,#fcfdffeb 40%,#fcfdff22 88%),var(--route-photo) center right/cover,#f5f8fe;border-bottom:1px solid var(--line)}
.code{font:730 .69rem/1.3 var(--mono);text-transform:uppercase;letter-spacing:.1em;color:#3d5683}
h2{font:790 clamp(1.8rem,7cqi,2.7rem)/1 system-ui;letter-spacing:-.067em;margin:.3rem 0}
.summary{color:#395782;font-size:.83rem;margin-top:.2rem}
.overview{background:#eef4fd;padding:1rem 1.23rem .64rem;border-bottom:1px solid var(--line);color:#425a83}
.track{height:.78rem;border:1px solid #224c9b;background:#d5e2f8;border-radius:.16rem;position:relative;margin:.25rem .35rem .44rem}
.elapsed{height:100%;width:100%;transform:scaleX(var(--elapsed,0));transform-origin:left;background:#2b54c1;transition:transform .3s cubic-bezier(.26,.65,.3,1)}
.stopdot{position:absolute;inset:0 auto 0 var(--at);border-left:1px solid white;opacity:.8}
.cursor{position:absolute;top:50%;left:var(--at,0%);width:.87rem;height:.87rem;border:2px solid #233d73;border-radius:50%;background:#ffdc68;transform:translate(-50%,-50%);transition:left .3s cubic-bezier(.26,.65,.3,1)}
.endpoints{display:flex;justify-content:space-between;font:700 .69rem/1.2 var(--mono)}
.list{list-style:none;padding:.5rem 1.22rem .62rem}
li{position:relative;border-bottom:1px solid #cbd5e8}
.stop{appearance:none;display:grid;grid-template-columns:clamp(3.9rem,15cqi,5.6rem) minmax(0,1fr) auto;align-items:center;gap:.45rem;width:100%;min-height:2.8rem;text-align:left;padding:.3rem .3rem;color:var(--ink);background:none;border:0;cursor:pointer}
.stop:hover{background:#eef4fd}
.stop:focus-visible{outline:2px solid #1745b5;outline-offset:-2px}
.stop[aria-expanded="true"]{background:#e9f1ff}
.timestamp{font:750 .76rem/1.1 var(--mono);font-variant-numeric:tabular-nums}
.name{font:740 .87rem/1.26 system-ui;overflow-wrap:anywhere}
.state{min-width:2.2rem;text-align:right;font:700 .7rem/1.2 var(--mono)}
.detail{margin:0;padding:.5rem .55rem .68rem clamp(4.55rem,17cqi,6.35rem);color:#2c4a7c;background:#f1f6fe;border-top:1px dashed #bed0ed;font-size:.83rem;overflow-wrap:anywhere}
.empty{padding:1rem 1.23rem;color:var(--muted)}
@container(max-width:29rem){header,.overview,.list,.empty{padding-inline:.73rem}.detail{padding-left:.65rem}}
@media(prefers-reduced-motion:reduce){.cursor,.elapsed{transition:none}}
</style>
<section aria-labelledby="trip-heading">
<header><p class="code">Signal Atlas · Journey strip</p><h2 id="trip-heading">Trip Timeline</h2><p class="summary"></p></header>
<div class="overview" hidden aria-hidden="true"><div class="track"><div class="elapsed"></div><span class="cursor"></span></div><div class="endpoints"><span></span><span></span></div></div>
<p class="empty">No planned stops supplied.</p><ol class="list" aria-label="Planned itinerary"></ol>
</section>`;
  shadow.querySelector('header').style.setProperty('--route-photo',`url("${asset('./harbor-through-glass.webp')}")`);
  shadow.querySelector('.list').addEventListener('click',event=>{
   const button=event.target.closest('button.stop');if(button)this.#select(Number(button.dataset.index));
  });
  shadow.querySelector('.list').addEventListener('keydown',event=>{
   const button=event.target.closest('button.stop');if(!button||!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
   event.preventDefault();const index=Number(button.dataset.index);
   const target=event.key==='Home'?0:event.key==='End'?this.#stops.length-1:index+(event.key==='ArrowDown'?1:-1);
   this.shadowRoot.querySelectorAll('.stop')[Math.min(this.#stops.length-1,Math.max(0,target))]?.focus();
  });
 }
 get activeStop(){return this.#stops[this.#active]?.id??null;}
 set itinerary(records){
  this.#stops=clean(records);this.#active=0;this.#render();
 }
 connectedCallback(){this.#render();}
 #select(index){
  const previous=this.activeStop;
  if(!this.#stops[index])return;
  this.#active=this.#active===index?-1:index;
  this.#highlight();
  this.dispatchEvent(new CustomEvent('tripstopchange',{bubbles:true,composed:true,detail:{id:this.activeStop,previous}}));
 }
 #percent(n){return this.#duration>0?(n-this.#stops[0].arrival)/this.#duration*100:0;}
 get #duration(){return this.#stops.length?this.#stops.at(-1).arrival-this.#stops[0].arrival:0;}
 #render(){
  const root=this.shadowRoot,list=root.querySelector('.list'),has=Boolean(this.#stops.length);
  root.querySelector('.overview').hidden=!has;root.querySelector('.empty').hidden=has;list.hidden=!has;
  root.querySelector('.summary').textContent=has?`${this.#stops.length} ${this.#stops.length===1?'stop':'stops'} · ${this.#duration} min scheduled · Arrival to arrival`:'Planned itinerary';
  list.replaceChildren();root.querySelectorAll('.stopdot').forEach(dot=>dot.remove());
  if(!has)return;
  const endpoints=root.querySelectorAll('.endpoints span');
  endpoints[0].textContent=time(this.#stops[0].arrival);endpoints[1].textContent=time(this.#stops.at(-1).arrival);
  for(const [i,stop] of this.#stops.entries()){
   const li=make('li'),button=make('button',undefined,'stop');
   const marker=make('span','', 'stopdot');
   marker.style.setProperty('--at',`${this.#percent(stop.arrival)}%`);root.querySelector('.track').append(marker);
   button.type='button';button.dataset.index=String(i);button.setAttribute('aria-controls',`stop-note-${i}`);
   button.append(make('span',time(stop.arrival),'timestamp'),make('span',stop.label,'name'),make('span','', 'state'));
   const leg=i?stop.arrival-this.#stops[i-1].departure:0, dwell=stop.departure-stop.arrival;
   const detail=make('p',[
    i?`${leg} min from ${this.#stops[i-1].label}`:'First stop',
    dwell?`${dwell} min at stop · departs ${time(stop.departure)}`:'',
    stop.mode,stop.detail
   ].filter(Boolean).join(' · '),'detail');
   detail.id=`stop-note-${i}`;li.append(button,detail);list.append(li);
  }
  this.#highlight();
 }
 #highlight(){
  const root=this.shadowRoot,stop=this.#stops[this.#active];
  const cursor=root.querySelector('.cursor'),percent=stop?this.#percent(stop.arrival):0;
  cursor.hidden=!stop;cursor.style.setProperty('--at',`${percent}%`);root.querySelector('.elapsed').style.setProperty('--elapsed',percent/100);
  root.querySelectorAll('.stop').forEach((button,index)=>{
   const expanded=index===this.#active;
   button.setAttribute('aria-expanded',String(expanded));button.querySelector('.state').textContent=expanded?'−':'+';
   button.querySelector('.state').setAttribute('aria-hidden','true');
   button.nextElementSibling.hidden=!expanded;
  });
 }
}
if(!customElements.get('atlas-trip-timeline'))customElements.define('atlas-trip-timeline',AtlasTripTimeline);
