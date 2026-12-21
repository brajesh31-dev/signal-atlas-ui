const bridgeLabels={available:'Bridge reported available. Ask station staff before boarding.',unavailable:'No bridge reported for this door.',unknown:'Bridge availability was not supplied.'};
const normalize=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max?n:null;
const word=x=>typeof x==='string'?x.trim():'';
export class AtlasPlatformGapGuide extends HTMLElement{
 #doors=[];#chosen='';
 constructor(){
  super();const r=this.attachShadow({mode:'open'});
  r.innerHTML=`
<style>
:host{display:block;container-type:inline-size;font:500 .91rem/1.4 system-ui;color:#16325e;--edge:#a6bbd8;--blue:#254ca9;--mono:ui-monospace,monospace}
*{box-sizing:border-box}h2,p,dl,dd{margin:0}
section{background:#fbfdff;border:1px solid #91adcf;border-top:.26rem solid #2751a5}
header{padding:.86rem 1.12rem .66rem;background:linear-gradient(90deg,#fcfdff 3%,#fcfdffe8 48%,#fcfdff16 96%),var(--sill) center right/cover,#f9fcff;border-bottom:1px solid var(--edge)}
.code{font:735 .67rem/1.24 var(--mono);letter-spacing:.105em;text-transform:uppercase;color:#3d5882}
h2{font:790 clamp(1.66rem,6.7cqi,2.61rem)/1.06 system-ui;letter-spacing:-.063em;margin:.24rem 0}
.body{padding:.72rem 1.11rem .68rem}
label{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:.43rem;color:#3b557d;font:700 .77rem var(--mono)}
select{width:100%;min-width:0;min-height:2.75rem;padding:.25rem .38rem;background:white;border:1px solid #9cb3d6;border-radius:.14rem;color:#19386b;font:680 .82rem system-ui}
select:focus-visible{outline:2px solid #234fab;outline-offset:2px}
.figure{margin-top:.55rem;background:#eef4ff;border:1px solid var(--edge)}
.figure svg{display:block;width:100%;height:auto;max-height:9rem}
.captions{display:flex;justify-content:space-between;padding:.3rem .54rem;border-top:1px solid #b6c8e5;color:#3d587f;font:650 .69rem var(--mono);gap:.5rem}
.numbers{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.34rem .69rem;margin:.48rem 0 .04rem}
dt{color:#3e5982;font-size:.75rem}dd{font:770 .89rem/1.24 var(--mono);color:#173967;overflow-wrap:anywhere}
footer{padding:.46rem 1.12rem .61rem;border-top:1px solid var(--edge);background:#f0f5ff;color:#294976;font-size:.8rem}
.disclaimer{margin-top:.14rem;font-size:.72rem;color:#415b83}
@container(max-width:27rem){header,.body,footer{padding-inline:.64rem}}
</style>
<section aria-labelledby="gap-heading"><header><p class="code">Signal Atlas · Boarding measurements</p><h2 id="gap-heading">Platform Gap Guide</h2></header>
<div class="body">
 <label>Door <select></select></label>
 <div class="figure" aria-hidden="true">
  <svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid meet">
   <rect class="platform" x="18" y="76" width="146" height="21" fill="#7c91ba"/>
   <rect class="train" x="217" y="76" width="166" height="21" fill="#234fa5"/>
   <path class="gap-line" d="" fill="none" stroke="#a3680a" stroke-width="2"/>
   <path class="step-line" d="" fill="none" stroke="#214fae" stroke-width="2"/>
  </svg>
  <div class="captions"><span>Platform edge</span><span>Schematic · not to scale</span><span>Carriage sill</span></div>
 </div>
 <dl class="numbers"><div><dt>Horizontal gap</dt><dd class="gap-value"></dd></div><div><dt>Vertical step</dt><dd class="step-value"></dd></div></dl>
</div><footer role="status"><p class="bridge"></p><p class="disclaimer">Reports only. Measurements do not certify safe boarding.</p></footer>
</section>`;
  r.querySelector('header').style.setProperty('--sill',`url("${new URL('./platform-sill.webp', import.meta.url).href}")`);
  r.querySelector('select').addEventListener('change',ev=>{
   const previous=this.#chosen;
   if(previous===ev.target.value)return;
   this.#chosen=ev.target.value;this.#paint();
   this.dispatchEvent(new CustomEvent('boardingdoorchange',{bubbles:true,composed:true,detail:{id:this.value,previous:previous||null,measurement:this.measurement}}));
  });
 }
 connectedCallback(){this.#paint();}
 get value(){return this.#chosen||null;}
 set value(id){if(this.#doors.some(d=>d.id===id)){this.#chosen=id;this.#paint();}}
 get measurement(){
  const entry=this.#doors.find(d=>d.id===this.#chosen);
  return entry?{gapMm:entry.gapMm,stepMm:entry.stepMm,bridge:entry.bridge}:null;
 }
 set doors(records){
  const seen=new Set();
  this.#doors=(Array.isArray(records)?records:[]).slice(0,36).flatMap(d=>{
   const id=word(d?.id),name=word(d?.name);
   if(!id||!name||seen.has(id))return [];
   seen.add(id);
   return [{id,name,gapMm:normalize(d.gapMm,0,1000),stepMm:normalize(d.stepMm,-500,500),bridge:Object.hasOwn(bridgeLabels,d.bridge)?d.bridge:'unknown'}];
  });
  if(!this.#doors.some(x=>x.id===this.#chosen))this.#chosen=this.#doors[0]?.id??'';
  const select=this.shadowRoot.querySelector('select');
  select.replaceChildren(...this.#doors.map(d=>new Option(d.name,d.id)));
  this.#paint();
 }
 #paint(){
  const r=this.shadowRoot,m=this.measurement;
  const select=r.querySelector('select');select.disabled=!m;select.value=this.#chosen;
  r.querySelector('.gap-value').textContent=m?.gapMm==null?'Not reported':`${m.gapMm} mm`;
  r.querySelector('.step-value').textContent=m?.stepMm==null?'Not reported':
   m.stepMm===0?'0 mm reported':`${Math.abs(m.stepMm)} mm ${m.stepMm>0?'up':'down'}`;
  const width=m?.gapMm==null?54:Math.min(118,m.gapMm*.42),x=164+width;
  const step=m?.stepMm==null?76:76-Math.min(25,Math.max(-19,m.stepMm*.19));
  const train=r.querySelector('.train');train.setAttribute('x',x);train.setAttribute('width',383-x);train.setAttribute('y',step);
  r.querySelector('.gap-line').setAttribute('d',m?.gapMm==null||!width?'':`M164 105 H${x} M164 101 V109 M${x} 101 V109`);
  r.querySelector('.step-line').setAttribute('d',m?.stepMm==null||m.stepMm===0?'':`M${x+13} ${step} V76 M${x+9} ${step} H${x+17} M${x+9} 76 H${x+17}`);
  r.querySelector('.figure').style.opacity=m?.gapMm==null&&m?.stepMm==null?'0.56':'1';
  r.querySelector('.bridge').textContent=m?bridgeLabels[m.bridge]:'No door measurements supplied.';
 }
}
if(!customElements.get('atlas-platform-gap-guide'))customElements.define('atlas-platform-gap-guide',AtlasPlatformGapGuide);
