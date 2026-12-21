const asset=name=>new URL(name,import.meta.url).href;
const cap=30;
const clamp=n=>Math.min(cap,Math.max(0,Math.round(n)));
const svgNS='http://www.w3.org/2000/svg';
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
export class AtlasWalkingRadius extends HTMLElement{
 #stops=[];#budget=12;#previous=12;
 constructor(){
  super();const r=this.attachShadow({mode:'open'});
  r.innerHTML=`
<style>
:host{display:block;container-type:inline-size;color:#152f5d;font:500 .91rem/1.42 system-ui;--edge:#aebfda;--blue:#2651a5;--mono:ui-monospace,monospace}
*{box-sizing:border-box}h2,p,ul{margin:0}[hidden]{display:none!important}
section{background:#fafdff;border:1px solid #91aace;border-bottom:.26rem solid #2753aa}
header{padding:.86rem 1.13rem .62rem;border-top:.25rem solid #2753aa;border-bottom:1px solid var(--edge)}
.code{font:740 .68rem/1.3 var(--mono);letter-spacing:.11em;text-transform:uppercase;color:#3b5784}
h2{font:785 clamp(1.7rem,6.5cqi,2.65rem)/1 system-ui;letter-spacing:-.067em;margin:.28rem 0 .24rem}
.wall{display:grid;grid-template-columns:minmax(11rem,1fr) minmax(10.2rem,1fr);gap:.8rem;padding:.75rem 1.1rem}
.draw{background:var(--print) center/cover,#eff5ff;aspect-ratio:1;isolation:isolate;border:1px solid #9db4d8}
.draw svg{display:block;width:100%;height:100%}
.guide{fill:none;stroke:#5884bf;stroke-width:.7;stroke-dasharray:2 3}
.ring{fill:#5b82df38;stroke:#285bcc;stroke-width:1.3}
.origin{fill:#183e98;stroke:white;stroke-width:.7}
.stop circle{fill:#a6b5ca;stroke:white;stroke-width:.7}
.stop[data-in] circle{fill:#f8c856;stroke:#244a9c}
.stop text{fill:#183b79;font:740 6px var(--mono);text-anchor:middle;pointer-events:none;paint-order:stroke;stroke:#f4f8ff;stroke-width:1.5px}
.controls{min-width:0}
.label{display:flex;justify-content:space-between;align-items:baseline;gap:.45rem;font:750 .83rem system-ui}
.time{color:#2048a4;font:780 1.05rem/1.2 var(--mono);white-space:nowrap}
input{width:100%;height:2.75rem;accent-color:#2450ac;margin:0}
input:focus-visible{outline:2px solid #204fae;outline-offset:0}
.scale{display:flex;justify-content:space-between;color:#405a83;font:680 .67rem/1.3 var(--mono)}
.list{list-style:none;padding:0;margin:.56rem 0 0;max-height:12rem;overflow:auto;border-top:1px solid #acbdd8}
.list li{display:flex;justify-content:space-between;gap:.4rem;padding:.34rem .19rem;border-bottom:1px solid #d1def1;font-size:.79rem;overflow-wrap:anywhere}
.list:focus-visible{outline:2px solid #204fae;outline-offset:0}
.minutes{white-space:nowrap;color:#2e4e80;font:720 .75rem/1.3 var(--mono)}
footer{padding:.53rem 1.13rem .63rem;background:#ebf3ff;border-top:1px solid var(--edge);color:#224278;font-size:.79rem}
@container(max-width:30rem){.wall{grid-template-columns:minmax(0,1fr);gap:.55rem}.draw{width:min(19rem,100%);margin:auto}header,.wall,footer{padding-inline:.67rem}}
</style>
<section aria-labelledby="heading"><header><p class="code">Signal Atlas · Access estimate</p><h2 id="heading">Walking Radius</h2></header>
<div class="wall">
 <div class="draw" aria-hidden="true"><svg viewBox="0 0 160 160">
  <circle class="guide" cx="80" cy="80" r="22"/><circle class="guide" cx="80" cy="80" r="44"/><circle class="guide" cx="80" cy="80" r="66"/>
  <circle class="ring" cx="80" cy="80" r="0"/><circle class="origin" cx="80" cy="80" r="3.4"/><g class="points"></g>
 </svg></div>
 <div class="controls"><label class="label" for="walk-budget">Walking budget <span class="time" aria-hidden="true"></span></label>
 <input id="walk-budget" type="range" min="0" max="30" step="1" value="12">
 <div class="scale" aria-hidden="true"><span>0 min</span><span>30 min</span></div>
 <ul class="list" aria-label="Reachable stops" tabindex="0"></ul></div>
</div><footer role="status"></footer>
</section>`;
  r.querySelector('.draw').style.setProperty('--print',`url("${asset('./walking-print.webp')}")`);
  const input=r.querySelector('input');
  input.addEventListener('input',()=>{this.#budget=Number(input.value);this.#paint();});
  input.addEventListener('change',()=>{
   if(this.#previous===this.#budget)return;
   const previous=this.#previous;this.#previous=this.#budget;
   this.dispatchEvent(new CustomEvent('walkingradiuschange',{bubbles:true,composed:true,detail:{budget:this.#budget,previous,reachable:this.reachable}}));
  });
 }
 connectedCallback(){this.#paint();}
 set budget(value){if(typeof value!=='number'||!Number.isFinite(value))return;this.#budget=clamp(value);this.#previous=this.#budget;this.shadowRoot.querySelector('input').value=String(this.#budget);this.#paint();}
 get budget(){return this.#budget;}
 get reachable(){return this.#stops.filter(stop=>stop.minutes<=this.#budget).map(stop=>stop.id);}
 set stops(records){
  const used=new Set();
  this.#stops=(Array.isArray(records)?records:[]).slice(0,24).flatMap((s,i)=>{
   if(typeof s?.id!=='string'||!s.id.trim()||used.has(s.id)||typeof s.name!=='string'||!s.name.trim()||!Number.isInteger(s.minutes)||s.minutes<0||s.minutes>cap)return [];
   used.add(s.id);const bearing=Number.isFinite(s.bearing)?((s.bearing%360)+360)%360:i*137.5;
   return [{id:s.id,name:s.name.trim(),minutes:s.minutes,bearing}];
  }).sort((a,b)=>a.minutes-b.minutes||a.name.localeCompare(b.name));
  this.#paint();
 }
 #paint(){
  const r=this.shadowRoot;const within=new Set(this.reachable),input=r.querySelector('input');
  input.setAttribute('aria-valuetext',`${this.#budget} minutes`);
  r.querySelector('.time').textContent=`${this.#budget} min`;
  r.querySelector('.ring').setAttribute('r',String(66*this.#budget/cap));
  const points=r.querySelector('.points'),list=r.querySelector('.list'),rows=[];
  points.replaceChildren();
  this.#stops.forEach((s,i)=>{
   const a=s.bearing*Math.PI/180,len=66*s.minutes/cap;
   const x=80+Math.sin(a)*len,y=80-Math.cos(a)*len;
   const group=document.createElementNS(svgNS,'g');group.classList.add('stop');group.toggleAttribute('data-in',within.has(s.id));
   const dot=document.createElementNS(svgNS,'circle');dot.setAttribute('cx',x);dot.setAttribute('cy',y);dot.setAttribute('r','3');
   const text=document.createElementNS(svgNS,'text');text.setAttribute('x',x);text.setAttribute('y',y-5);text.textContent=String(i+1);
   group.append(dot,text);points.append(group);
   if(within.has(s.id)){const li=make('li');li.append(make('span','',`${i+1}. ${s.name}`),make('span','minutes',`${s.minutes} min`));rows.push(li);}
  });
  if(!rows.length)rows.push(make('li','',this.#stops.length?'No stops within this budget.':'No walking estimates supplied.'));
  list.replaceChildren(...rows);
  r.querySelector('footer').textContent=this.#stops.length?`${within.size} of ${this.#stops.length} stops within ${this.#budget} minutes. Duration diagram, not a distance map.`:'Add stops with estimated walking times. No location access.';
 }
}
if(!customElements.get('atlas-walking-radius'))customElements.define('atlas-walking-radius',AtlasWalkingRadius);
