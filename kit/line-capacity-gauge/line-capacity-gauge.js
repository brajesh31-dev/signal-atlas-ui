const face = new URL('./capacity-dial.webp', import.meta.url).href;
const number=new Intl.NumberFormat('en-GB');
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const title=v=>typeof v==='string'?v.trim():'';
const int=v=>Number.isSafeInteger(v)&&v>=0&&v<=1e9;
const css=`
:host{display:block;color:#153057;font:500 .92rem/1.42 system-ui}
*{box-sizing:border-box}button{font:inherit;color:inherit}
.panel{border:1px solid #93aacf;border-radius:.56rem;overflow:hidden;background:#f7fbff}
header{background:#163c79;color:#fff;display:flex;align-items:center;justify-content:space-between;gap:.5rem;padding:.7rem .85rem}
header small,.units{font:730 .68rem ui-monospace,monospace}
.bank{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.65fr);gap:.8rem;padding:.8rem .85rem;align-items:start}
.controls{min-width:0;display:grid;gap:.4rem}
.controls button{min-height:2.8rem;text-align:left;cursor:pointer;background:#fdfdff;border:1px solid #9bb0d3;border-radius:.3rem;overflow-wrap:anywhere;padding:.43rem .53rem}
.controls button[aria-pressed=true]{background:#deeaff;border-color:#5376b0;box-shadow:inset 4px 0 #234b8c}
.controls button:focus-visible{outline:2px solid #2559a4;outline-offset:2px}
.display{position:relative;overflow:hidden;border:1px solid #96afd1;border-radius:.4rem;isolation:isolate;background:#e5edf7}
.display img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.36;z-index:-1}
.window{padding:.5rem .62rem;background:#ffffffde}
figure{margin:0;padding:.38rem .62rem .46rem}
svg{display:block;width:min(11.5rem,100%);margin:auto;color:#173f7b;overflow:visible}
svg .sweep{fill:none;stroke:#899fbd;stroke-width:5}svg .end{fill:none;stroke:#d4af42;stroke-width:5}svg .hand{stroke:#144484;stroke-width:4;stroke-linecap:round;transform:rotate(var(--angle,-80deg));transform-origin:94px 88px}
svg .pin{fill:#f1c957;stroke:#244c80;stroke-width:2}
figure[data-unknown] .hand,figure[data-unknown] .pin{visibility:hidden}
@media(prefers-reduced-motion:no-preference){svg .hand{transition:transform .38s cubic-bezier(.2,.68,.33,1)}}
.units{text-align:center;color:#2d4c74}.status{margin:0}.assumption{margin:.35rem 0 0;font-size:.72rem;color:#325074}
@media(max-width:480px){.bank{grid-template-columns:minmax(0,1fr);gap:.58rem}.controls{grid-template-columns:repeat(auto-fit,minmax(7.4rem,1fr))}}
`;
class AtlasLineCapacityGauge extends HTMLElement{
  #root=this.attachShadow({mode:'open'});#windows=[];#active='';#line='';#buttons;#name;#figure;#status;#units;
  connectedCallback(){
    if(this.#buttons)return;
    this.#root.innerHTML=`<style>${css}</style><section class="panel" aria-label="Line capacity gauge">
      <header><strong>Line capacity gauge</strong><small></small></header>
      <div class="bank"><div class="controls" role="group" aria-label="Reporting windows"></div>
      <div class="display"><img alt="" src="${face}"><figure data-unknown>
      <svg viewBox="0 0 188 100" aria-hidden="true"><path class="sweep" d="M24 76 A71 71 0 0 1 164 76"/><path class="end" d="M146 42 A71 71 0 0 1 164 76"/>
      <path class="hand" d="M94 88 V27"/><circle class="pin" cx="94" cy="88" r="6"/></svg><figcaption class="units"></figcaption></figure>
      <div class="window"><p class="status" role="status"></p><p class="assumption">Line-wide counts, not seat availability.</p></div></div></div>
    </section>`;
    const q=x=>this.#root.querySelector(x);this.#buttons=q('.controls');this.#name=q('header small');this.#figure=q('figure');this.#status=q('.status');this.#units=q('.units');
    this.#buttons.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.dataset.key===this.#active)return;this.#active=b.dataset.key;this.#paint();});
    this.#render();
  }
  set capacity(payload){
    const active=this.#active,keys=new Set();this.#windows=[];this.#line=title(payload?.line);
    for(const w of Array.isArray(payload?.windows)?payload.windows:[]){
      const id=title(w?.id),label=title(w?.label);if(!slug.test(id)||keys.has(id)||!label)continue;
      keys.add(id);this.#windows.push({id,label,count:int(w.count)?w.count:null,capacity:int(w.capacity)&&w.capacity>0?w.capacity:null});
    }
    this.#active=keys.has(active)?active:this.#windows[0]?.id||'';if(this.#buttons)this.#render();
  }
  #render(){
    this.#name.textContent=this.#line||'LINE NOT SUPPLIED';
    this.#buttons.replaceChildren(...this.#windows.map(w=>{
      const b=document.createElement('button');b.type='button';b.dataset.key=w.id;b.textContent=w.label;return b;
    }));this.#paint();
  }
  #paint(){
    for(const b of this.#buttons.children)b.setAttribute('aria-pressed',String(b.dataset.key===this.#active));
    const w=this.#windows.find(x=>x.id===this.#active),known=!!w&&w.count!==null&&w.capacity!==null;
    this.#figure.toggleAttribute('data-unknown',!known);
    if(!known){
      this.#units.textContent='NO RATIO';
      this.#status.textContent=!w?'No reporting windows supplied.':w.count===null&&w.capacity===null?'Passenger count and capacity are not supplied.':w.count===null?'Passenger count is not supplied.':'Capacity is not supplied.';return;
    }
    const pct=100*w.count/w.capacity;
    const rounded=new Intl.NumberFormat('en-GB',{maximumFractionDigits:1}).format(pct);
    this.#figure.style.setProperty('--angle',(-80+Math.min(100,pct)*1.6)+'deg');
    this.#units.textContent=(w.count>w.capacity?'ABOVE REPORTED CAPACITY':'REPORTED UTILIZATION');
    this.#status.textContent=number.format(w.count)+' of '+number.format(w.capacity)+' · '+rounded+'%';
  }
}
if(!customElements.get('atlas-line-capacity-gauge'))customElements.define('atlas-line-capacity-gauge',AtlasLineCapacityGauge);
