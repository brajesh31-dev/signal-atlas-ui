const asset=name=>new URL(name,import.meta.url).href;
const number=(n,fallback=50)=>n!==null&&n!==''&&Number.isFinite(Number(n))?Number(n):fallback;
const coord=n=>Math.max(9,Math.min(91,number(n)));
const key=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
export class AtlasLocationFinder extends HTMLElement {
  static formAssociated=true;
  #internals; #items=[]; #value=''; #disabled=false; #audio;
  constructor(){
    super();this.#internals=this.attachInternals();
    const r=this.attachShadow({mode:'open'});
    r.innerHTML=`
<style>
:host{display:block;container-type:inline-size;color:#112752;font:500 .95rem/1.45 Arial,system-ui,sans-serif;--paper:#fcfdff;--route:#1743c9;--edge:#c9d6e8;--muted:#4b5e7c;--mono:ui-monospace,monospace}
*{box-sizing:border-box}[hidden]{display:none!important}
.board{border:1px solid #91abd2;border-top:.49rem solid var(--route);background:var(--paper);box-shadow:0 .65rem 1.7rem #263a6215}
header{display:flex;justify-content:space-between;gap:.65rem;align-items:center;padding:1.15rem 1.35rem .95rem;background:#f9fcff;border-bottom:1px solid var(--edge)}
h2,p{margin:0}h2{margin-top:.3rem;font:780 clamp(1.65rem,6vw,2.8rem)/.98 system-ui;letter-spacing:-.07em}
.micro{font:700 .68rem/1.4 var(--mono);text-transform:uppercase;letter-spacing:.10em;color:var(--muted)}
button{font:inherit;color:inherit;cursor:pointer}button:disabled{cursor:default}
.tools{display:flex;align-items:center;gap:.4rem}.sound{min-height:2.75rem;padding:.34rem .5rem;background:white;color:#112752;border:1px solid var(--edge);border-radius:.22rem;font:700 .66rem var(--mono);white-space:nowrap}
.code{background:var(--route);color:white;font:770 .73rem/1 var(--mono);padding:.42rem .46rem;border-radius:.22rem}
.layout{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)}
.map{width:100%;min-width:0;position:relative;min-height:15.7rem;background:#eaf0f9;border-right:1px solid var(--edge);container-type:inline-size}
.map svg,.map img,.markers{position:absolute;inset:0;width:100%;height:100%}
.map svg,.map img{pointer-events:none}.map img{object-fit:fill}.blocks{fill:#dce6f3;stroke:#cddcee;stroke-width:1}
.water{fill:#c6d9f1}.park{fill:#dbe9e4}.streets{fill:none;stroke:#fcfdff;stroke-width:5}
.network{fill:none;stroke:#6f91ca;stroke-width:3;stroke-dasharray:5 5}.network.alt{stroke:#4268a3}
.locator{position:absolute;left:var(--x);top:var(--y);width:2.75rem;height:2.75rem;display:grid;place-items:center;transform:translate(-50%,-50%);border:0;background:none;padding:0;z-index:1;color:#fff}
.locator:hover,.locator:focus-visible,.locator[aria-pressed=true]{z-index:2}
.locator span{position:relative;display:grid;place-items:center;width:1.7rem;height:1.7rem;background:#21438c;border:2px solid white;border-radius:50%;box-shadow:0 2px 5px #1c34634a;font:780 .66rem var(--mono);pointer-events:none;transition:transform .23s cubic-bezier(.21,.76,.25,1)}
.locator[aria-pressed=true] span{transform:translateY(-.2rem);background:#ffdc67;border-color:#152c59;color:#152c59;box-shadow:0 0 0 .2rem #fdfeff,0 0 0 .32rem var(--route)}
.locator.placed span::after{content:"";position:absolute;inset:-.33rem;border:2px solid #1743c9;border-radius:50%;animation:fix .47s ease-out both}
@keyframes fix{from{transform:scale(.8);opacity:1}to{transform:scale(1.8);opacity:0}}
.map-label{position:absolute;pointer-events:none;right:.55rem;bottom:.55rem;background:#f8fbff;border:1px solid var(--edge);color:#2b4671;padding:.18rem .35rem;font:700 .63rem var(--mono);text-transform:uppercase}
.panel{padding:.95rem 1rem .85rem;min-width:0}
.search-label{display:block;margin-bottom:.3rem}
.search-row{display:flex;align-items:stretch;gap:.35rem}
input{color:#112752;font:inherit;width:100%;min-width:0;min-height:2.75rem;padding:.4rem .55rem;border:1px solid #8fa9cf;border-radius:0;background:white}
.clear{min-height:2.75rem;min-width:2.75rem;border:1px solid var(--edge);background:#f5f9ff;font-size:1.15rem}
.results{list-style:none;margin:.5rem 0 0;padding:0;max-height:13.8rem;overflow:auto}
.results li+li{border-top:1px solid var(--edge)}
.choice{min-height:2.75rem;width:100%;display:grid;grid-template-columns:1.66rem minmax(0,1fr);align-items:center;gap:.5rem;text-align:left;background:none;border:0;padding:.33rem .22rem;overflow-wrap:anywhere}
.choice:hover{background:#eef4ff}.choice[aria-pressed=true]{background:#eaf1ff}.choice[aria-pressed=true] i{background:#ffdc67;color:#152c59;border-color:#aa7b0a}
.choice i{display:grid;place-items:center;font:750 .65rem var(--mono);border:1px solid #829bc1;color:#1c3b71;min-height:1.45rem;border-radius:.16rem}
.choice b{display:block;font:740 .85rem/1.2 system-ui}.choice small{display:block;color:#405a7e;font-size:.79rem;line-height:1.22}
.empty{color:var(--muted);padding:.7rem 0;font-size:.86rem}
.ticket{display:grid;grid-template-columns:minmax(0,1fr) 6.8rem;min-height:4.65rem;border-top:1px solid var(--edge);background:#f6f9ff}
.ticket-copy{padding:.58rem 1.35rem;color:#28436c;display:grid;align-content:center;gap:.13rem}
.ticket strong,.ticket p{overflow-wrap:anywhere}.ticket strong{font:750 1rem/1.14 system-ui;color:#112752}
.ticket-image{width:100%;height:100%;max-height:5.3rem;object-fit:cover;border-left:1px solid var(--edge)}
:focus-visible{outline:3px solid var(--route);outline-offset:-2px}
@container(max-width:34rem){.layout{grid-template-columns:minmax(0,1fr)}.map{border-right:0;border-bottom:1px solid var(--edge);min-height:12rem;aspect-ratio:1.78}.panel,header,.ticket-copy{padding-inline:.78rem}.code{display:none}.ticket{grid-template-columns:minmax(0,1fr) 5.4rem}}
@media(prefers-reduced-motion:reduce){.locator span{transition:none}.locator.placed span::after{animation:none;display:none}}
</style>
<section class="board" aria-labelledby="finder-title">
<header><div><div class="micro">Signal Atlas · 03</div><h2 id="finder-title">Location finder</h2></div><div class="tools"><button type="button" class="sound" aria-label="Location finder sound" aria-pressed="true">Sound on</button><span class="code" aria-hidden="true">LF</span></div></header>
<div class="layout">
<div class="map">
<svg class="diagram" viewBox="0 0 360 240" preserveAspectRatio="none" aria-hidden="true">
<path class="park" d="M18 27h82v67H18zM195 132h57v66h-57z"/>
<path class="water" d="M0 188l55-8 46 12 60 17 57 4 55-20 34-40 17-52 36-3v142H0z"/>
<path class="blocks" d="M104 24h63v62h-63zM174 24h62v62h-62zM245 25h69v61h-69zM30 102h67v58H30zM105 102h62v72h-62zM174 103h72v26h-72zM253 100h54v56h-54zM101 181h72v16h-72z"/>
<path class="streets" d="M0 96h360M171 0v207M101 0v184M242 0v191M20 19h302M12 163h289M320 5v94l-20 47-32 41-38 22"/>
<path class="network" d="M0 77h68l25 32h110l57 54h45l55-29"/><path class="network alt" d="M167 0v72l41 37h112l40-32"/>
</svg>
<img class="map-image" alt="" hidden><div class="markers" role="group" aria-label="Locations on map"></div><span class="map-label" aria-hidden="true">Schematic map</span>
</div>
<div class="panel">
<label class="search-label micro" for="atlas-query">Filter locations</label>
<div class="search-row"><input id="atlas-query" type="search" placeholder="Name or district" autocomplete="off"><button class="clear" type="button" aria-label="Clear search" disabled>×</button></div>
<ul class="results" aria-label="Matching locations"></ul><p class="empty" hidden>No locations match your search.</p>
</div></div>
<div class="ticket"><div class="ticket-copy" role="status"><div class="micro"></div><strong></strong><p></p></div><img class="ticket-image" alt=""></div>
</section>`;
    this.#audio=new Audio(asset('./finder-fix.wav'));this.#audio.preload='auto';this.#audio.volume=.43;
    r.querySelector('.ticket-image').src=asset('./platform-study.webp');
    r.querySelector('.sound').addEventListener('click',e=>{
      const b=e.currentTarget,on=b.getAttribute('aria-pressed')!=='true';
      b.setAttribute('aria-pressed',String(on));b.textContent=on?'Sound on':'Sound off';if(!on)this.#audio.pause();
    });
    r.querySelector('input').addEventListener('input',()=>this.#filter());
    r.querySelector('input').addEventListener('keydown',e=>{
      if(e.key==='Escape'&&e.currentTarget.value){e.preventDefault();this.#clear();}
      if(e.key==='ArrowDown'&&r.querySelector('.results li:not([hidden]) button')){
        e.preventDefault();r.querySelector('.results li:not([hidden]) button').focus();
      }
    });
    r.querySelector('.clear').addEventListener('click',()=>this.#clear());
  }
  connectedCallback(){this.#render();}
  get value(){return this.#value;}
  set value(id){const next=String(id??'');this.#value=this.#items.some(x=>x.id===next)?next:'';this.#sync();}
  set mapImage(url){
    const r=this.shadowRoot,img=r.querySelector('.map-image');
    if(url){img.src=String(url);img.hidden=false;}else{img.removeAttribute('src');img.hidden=true;}
    r.querySelector('.diagram').hidden=Boolean(url);
  }
  set locations(value){
    const seen=new Set();
    this.#items=(Array.isArray(value)?value:[]).slice(0,30).flatMap((v,i)=>{
      if(!v?.id||seen.has(String(v.id)))return [];
      const id=String(v.id);seen.add(id);
      return [{id,code:String(v.code??i+1),name:String(v.name??id),area:String(v.area??''),detail:String(v.detail??''),x:coord(v.x),y:coord(v.y)}];
    });
    if(!seen.has(this.#value))this.#value='';
    this.#render();
  }
  formResetCallback(){this.shadowRoot.querySelector('input').value='';this.#value='';this.#filter();}
  formDisabledCallback(disabled){this.#disabled=disabled;this.#sync();}
  formStateRestoreCallback(state){this.value=state;}
  #clear(){const field=this.shadowRoot.querySelector('input');field.value='';this.#filter();field.focus();}
  #pick(id){
    const previous=this.#value;
    if(previous===id||this.#disabled)return;
    this.value=id;
    const pin=[...this.shadowRoot.querySelectorAll('.locator')].find(x=>x.dataset.id===id);
    for(const p of this.shadowRoot.querySelectorAll('.placed'))p.classList.remove('placed');
    if(pin)pin.classList.add('placed');
    if(this.shadowRoot.querySelector('.sound').getAttribute('aria-pressed')==='true'){
      this.#audio.currentTime=0;this.#audio.play().catch(()=>{});
    }
    this.dispatchEvent(new CustomEvent('locationchange',{bubbles:true,composed:true,detail:{id,previous:previous||null}}));
  }
  #filter(){
    const r=this.shadowRoot,query=key(r.querySelector('input').value.trim()), terms=query.split(/\s+/).filter(Boolean);
    const visible=new Set(this.#items.filter(x=>terms.every(term=>key(x.code+' '+x.name+' '+x.area).includes(term))).map(x=>x.id));
    for(const option of r.querySelectorAll('[data-result]'))option.hidden=!visible.has(option.dataset.result);
    r.querySelector('.empty').hidden=!!visible.size;
    r.querySelector('.empty').textContent=this.#items.length?'No locations match your search.':'No locations provided.';
    this.#sync(visible.size);
  }
  #sync(count){
    const r=this.shadowRoot,selected=this.#items.find(x=>x.id===this.#value);
    for(const b of r.querySelectorAll('button[data-id]')){
      b.setAttribute('aria-pressed',String(b.dataset.id===this.#value));b.disabled=this.#disabled;
    }
    const field=r.querySelector('input');field.disabled=this.#disabled;
    r.querySelector('.clear').disabled=this.#disabled||!field.value;
    this.#internals.setFormValue(this.#disabled?null:selected?.id??null);
    count??=r.querySelectorAll('.results li:not([hidden])').length;
    r.querySelector('.ticket .micro').textContent=selected?'Selected location':`${count} ${count===1?'result':'results'}`;
    r.querySelector('.ticket strong').textContent=selected?selected.name:'Choose a location';
    r.querySelector('.ticket p').textContent=selected?selected.detail||selected.area:'Search the list or select a map marker.';
  }
  #render(){
    const r=this.shadowRoot,list=r.querySelector('.results'),map=r.querySelector('.markers');
    list.replaceChildren();map.replaceChildren();
    for(const x of this.#items){
      const pin=node('button','locator'), choice=node('button','choice'), li=node('li');
      for(const b of [pin,choice]){b.type='button';b.dataset.id=x.id;b.addEventListener('click',()=>this.#pick(x.id));}
      pin.dataset.result=x.id;pin.setAttribute('aria-label',x.name+' map marker');pin.style.setProperty('--x',x.x+'%');pin.style.setProperty('--y',x.y+'%');
      pin.append(node('span','',x.code));map.append(pin);
      li.dataset.result=x.id;
      const body=node('span');body.append(node('b','',x.name),node('small','',x.area));choice.append(node('i','',x.code),body);li.append(choice);list.append(li);
    }
    this.#filter();
  }
}
if(!customElements.get('atlas-location-finder'))customElements.define('atlas-location-finder',AtlasLocationFinder);
