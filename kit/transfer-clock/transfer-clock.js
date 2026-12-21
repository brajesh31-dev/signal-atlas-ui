const asset=name=>new URL(name,import.meta.url).href;
const limits={departure:60,walk:60,buffer:30};
const keys=Object.keys(limits);
const valid=(value,max)=>typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<=max;
const example={departure:15,walk:8,buffer:3};
export class AtlasTransferClock extends HTMLElement {
 static observedAttributes=['demo'];
 #preset=null;
 constructor(){
  super();
  const root=this.attachShadow({mode:'open'});
  const ticks=Array.from({length:13},(_,i)=>`<path d="M144 37v${i%3===0?12:6}" transform="rotate(${i*20-120} 144 144)"/>`).join('');
  root.innerHTML=`
<style>
:host{display:block;container-type:inline-size;color:#16294f;font:500 .9rem/1.43 system-ui;--cobalt:#214bb8;--ink:#142b57;--muted:#4b6180;--line:#b5c4dc;--mono:ui-monospace,monospace}
*{box-sizing:border-box}h2,p{margin:0}
article{background:#f8faff;border:1px solid #9bb2d0;border-bottom:.28rem solid #274b93}
header{padding:1rem 1.25rem .62rem;border-bottom:1px solid var(--line);background:#fcfdff}
.code{font:740 .68rem/1 var(--mono);letter-spacing:.12em;text-transform:uppercase;color:#355283}
h2{margin:.35rem 0;font:790 clamp(1.7rem,7cqi,2.7rem)/1 system-ui;letter-spacing:-.067em}
.frame{display:grid;grid-template-columns:minmax(12rem,1.38fr) minmax(11.5rem,1fr);align-items:center;gap:1rem;padding:1rem 1.25rem}
.clock{position:relative;max-width:21rem;width:100%;margin:auto;aspect-ratio:1}
.clock img,.clock svg{display:block;width:100%;height:100%;object-fit:contain;position:absolute;inset:0}
.clock svg{overflow:visible}
.ticks{stroke:#27406e;stroke-width:1.4;stroke-linecap:square}
.digits{font:680 10px var(--mono);fill:#122c55;text-anchor:middle}
.needle{transform-origin:144px 144px;transition:transform .38s cubic-bezier(.23,.72,.24,1);stroke-linecap:round}
.fields{display:grid;gap:.6rem;min-width:0}
label{display:grid;grid-template-columns:minmax(0,1fr) minmax(4.2rem,4.9rem);align-items:center;gap:.42rem;color:#263f67;font:690 .79rem system-ui}
input{min-height:2.75rem;width:100%;padding:.15rem .38rem;border:1px solid #9db0ce;border-radius:.2rem;font:730 .95rem var(--mono);color:#17305e;background:#fff}
input:focus-visible{outline:2px solid var(--cobalt);outline-offset:2px}
.legend{display:flex;gap:.7rem;flex-wrap:wrap;color:#405475;font-size:.76rem;margin:.23rem 0 0}
.legend span{display:inline-flex;align-items:center;gap:.25rem}
.legend i{width:.62rem;height:.19rem;background:#214bb8}
.legend span:last-child i{background:#a04c0a}
footer{padding:.63rem 1.25rem .77rem;border-top:1px solid var(--line);background:#eef4ff}
.result{font-weight:750}.formula{color:var(--muted);font-size:.81rem;margin-top:.12rem}
@container(max-width:31rem){.frame{grid-template-columns:minmax(0,1fr);gap:.2rem;padding:.6rem .8rem .9rem}.clock{width:min(100%,15rem)}header,footer{padding-inline:.8rem}}
@media(prefers-reduced-motion:reduce){.needle{transition:none}}
</style>
<article aria-labelledby="transfer-title">
 <header><p class="code">Signal Atlas · Connection desk</p><h2 id="transfer-title">Transfer Clock</h2></header>
 <div class="frame">
  <div class="clock" aria-hidden="true">
   <img class="dial" alt="">
   <svg viewBox="0 0 288 288" focusable="false">
    <g class="ticks">${ticks}</g>
    <g class="digits"><text x="66" y="198">0</text><text x="144" y="61" class="half">30</text><text x="224" y="198" class="full">60</text></g>
    <path class="needle available" d="M144 154V61" stroke="#214bb8" stroke-width="5"/>
    <path class="needle needed" d="M144 153V82" stroke="#a04c0a" stroke-width="3"/>
    <circle cx="144" cy="144" r="5.5" fill="#293955"/>
   </svg>
  </div>
  <div class="fields">
   <label>Departs in (min)<input type="number" min="0" max="60" step="1" required data-key="departure"></label>
   <label>Walk time (min)<input type="number" min="0" max="60" step="1" required data-key="walk"></label>
   <label>Extra buffer (min)<input type="number" min="0" max="30" step="1" required data-key="buffer"></label>
   <p class="legend"><span><i aria-hidden="true"></i> Available</span><span><i aria-hidden="true"></i> Needed</span></p>
  </div>
 </div>
 <footer role="status" aria-atomic="true"><p class="result"></p><p class="formula"></p></footer>
</article>`;
  root.querySelector('.dial').src=asset('./transfer-dial.webp');
  root.querySelector('.fields').addEventListener('input',()=>this.#paint());
  root.querySelector('.fields').addEventListener('change',()=>{
    const summary=this.summary;
    if(summary)this.dispatchEvent(new CustomEvent('transferestimate',{detail:summary,bubbles:true,composed:true}));
  });
 }
 connectedCallback(){this.#populate();}
 attributeChangedCallback(){this.#populate();}
 set estimate(value){this.#preset=value?Object.fromEntries(keys.map(key=>[key,value[key]])):null;this.#populate();}
 get summary(){
  const values=Object.fromEntries(keys.map(key=>[key,this.shadowRoot.querySelector(`[data-key="${key}"]`).valueAsNumber]));
  if(!keys.every(k=>valid(values[k],limits[k])))return null;
  const needed=values.walk+values.buffer, remaining=values.departure-needed;
  return {...values,needed,remaining,fits:remaining>=0};
 }
 #populate(){
  const value=this.#preset??(this.hasAttribute('demo')?example:{});
  for(const key of keys)this.shadowRoot.querySelector(`[data-key="${key}"]`).value=valid(value[key],limits[key])?value[key]:'';
  this.#paint();
 }
 #paint(){
  const root=this.shadowRoot,s=this.summary,max=s?.needed>60?90:60;
  root.querySelector('.half').textContent=String(max/2);
  root.querySelector('.full').textContent=String(max);
  root.querySelector('.clock svg').style.visibility=s?'visible':'hidden';
  for(const [name,n] of [['available',s?.departure??0],['needed',s?.needed??0]])root.querySelector('.'+name).style.transform=`rotate(${(n/max)*240-120}deg)`;
  root.querySelector('.result').textContent=!s?'Enter all three times in whole minutes.':s.remaining>0?`${s.remaining} min to spare`:s.remaining===0?'Just enough time':`${-s.remaining} min short`;
  root.querySelector('.formula').textContent=s?`${s.departure} available − (${s.walk} walk + ${s.buffer} buffer) = ${s.remaining} min · Planning estimate only`:'Clock display requires valid inputs. It does not use a live feed.';
 }
}
if(!customElements.get('atlas-transfer-clock'))customElements.define('atlas-transfer-clock',AtlasTransferClock);
