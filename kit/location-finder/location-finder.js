const asset=name=>new URL(name,import.meta.url).href;
const number=(n,fallback=50)=>n!==null&&n!==''&&Number.isFinite(Number(n))?Number(n):fallback;
const coord=n=>Math.max(9,Math.min(91,number(n)));
const key=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
export class AtlasLocationFinder extends HTMLElement {
  static formAssociated=true;
  #internals; #items=[]; #value=''; #disabled=false; #audio; #resize;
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

/* Survey Desk: the search, map and selected place share one readout. */
.board{border:1px solid #9ba9bb;border-top:.48rem solid #163465;border-radius:3px;overflow:hidden;box-shadow:0 .8rem 1.95rem #17355921;background:#fcfbf6}
header{background:#fcfbf6;padding:1.05rem 1.25rem .95rem;border-color:#acb9c9}
header .micro{color:#294977;letter-spacing:.15em}
h2{font:800 clamp(1.65rem,7cqw,2.75rem)/1.03 system-ui;letter-spacing:-.067em}
.sub{margin-top:.32rem;color:#435571;font-size:.81rem}
.layout{display:flex;flex-direction:column;background:#fbfaf3}
.panel{display:contents}
.search-deck{padding:.75rem 1.25rem;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:.65rem;border-bottom:1px solid #acb9c9}
.search-label{color:#2c4670;margin-bottom:.25rem}
.search-row{gap:.2rem}
.search-row input{background:#fffcf4;border:1px solid #7f93ae}
.clear{border-color:#7f93ae;background:#f7f5e8}
.reading{min-width:5.8rem;align-self:end;min-height:2.75rem;display:grid;align-content:center;justify-items:end;text-align:right;line-height:1.1;gap:.2rem;color:#42567a}
.reading b{font:740 1.14rem/1 ui-monospace,monospace;color:#183868}
.map{isolation:isolate;border-right:0;border-bottom:1px solid #95a7bb;height:clamp(15rem,55cqw,22rem);min-height:0;aspect-ratio:auto;order:1;background:#eee8d8;container-type:normal;overflow:hidden}
.map-image{opacity:1}.map-label{z-index:3;bottom:.6rem;left:.62rem;right:auto;color:#173565;background:#fffdf1;border:1px solid #7c90ab;padding:.25rem .38rem;letter-spacing:.07em}
.grid-label{pointer-events:none;z-index:3;position:absolute;top:.6rem;right:.62rem;color:#173565;background:#fffdf1;padding:.18rem .28rem;border:1px solid #7c90ab;font:750 .66rem var(--mono)}
.match-layer{z-index:1}.markers{z-index:2}
.map .match-layer{pointer-events:none}
.locator{touch-action:manipulation}
.locator span{border-radius:4px 4px 4px 0;transform:rotate(-6deg);background:#15386d;width:1.85rem;height:1.67rem;box-shadow:0 .17rem .18rem #17345d74}
.locator[aria-pressed=true] span{background:#ffe272;border-color:#132c58;transform:translateY(-.12rem) rotate(0deg);box-shadow:0 0 0 1px #fff7ce}
.locator.placed span::after{display:none}
.lens{position:absolute;z-index:1;left:var(--aim-x,50%);top:var(--aim-y,50%);width:clamp(4.3rem,17cqw,7.3rem);aspect-ratio:1;transform:translate(-50%,-50%);border:2px solid #163465;border-radius:100%;box-shadow:0 0 0 3px #fff9df,0 .32rem .85rem #182e5459,inset 0 0 0 .22rem #fade72;pointer-events:none;overflow:hidden;opacity:0;transition:left .34s cubic-bezier(.21,.72,.21,1),top .34s cubic-bezier(.21,.72,.21,1),opacity .16s ease-out;background:#f6f0d9}
.lens.has-location{opacity:1}
.lens::before{content:"";position:absolute;inset:0;background-image:var(--art);background-size:var(--lens-size);background-position:var(--lens-position);background-repeat:no-repeat;opacity:.93}
.lens::after{content:"";position:absolute;inset:.38rem;border:1px dashed #244977;border-radius:50%;background:linear-gradient(90deg,transparent calc(50% - .5px),#244977 50%,transparent calc(50% + .5px)),linear-gradient(0deg,transparent calc(50% - .5px),#244977 50%,transparent calc(50% + .5px));opacity:.67}
.match-ring{fill:#f9db6740;stroke:#173e83;stroke-width:.5;vector-effect:non-scaling-stroke;stroke-dasharray:2 2}
.map-list{order:2;border-bottom:1px solid #aab8c8;background:#fcfbf6;min-width:0}
.results{margin:0;max-height:9.25rem;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
.results li{border-bottom:1px solid #d3dae1}
.results li+li{border-top:0}.results li:nth-child(odd){border-right:1px solid #c4ceda}
.choice{padding:.36rem .65rem;min-height:3.05rem}
.choice:focus-visible{outline-offset:-3px}
.empty{padding:.65rem .9rem}
.ticket{display:block;background:#fffdf4;border-top:0;min-height:4.8rem}
.ticket-copy{padding:.65rem 1.25rem .75rem;border-left:.38rem solid #184278}
.ticket strong{font-size:1.03rem}
.ticket .micro{color:#385479}
.ticket[data-picked=true] .ticket-copy{border-left-color:#d5a221}
.ticket-image{display:none}
@container(max-width:31rem){.search-deck,header,.ticket-copy{padding-inline:.72rem}.search-deck{gap:.28rem}.reading{min-width:4.15rem;font-size:.57rem}.map{height:14.1rem}.choice{padding-inline:.42rem;gap:.32rem}.choice i{min-width:1.27rem}.choice b{font-size:.78rem}.choice small{font-size:.7rem}}
@container(max-width:20rem){.results{grid-template-columns:1fr}.results li:nth-child(odd){border-right:0}.map{height:13rem}}
@media(prefers-reduced-motion:reduce){.lens{transition:none}.locator span{transition:none}}
</style>
<section class="board" aria-labelledby="finder-title">
<header><div><div class="micro">Signal Atlas · 03 / Survey Desk</div><h2 id="finder-title">Location finder</h2><p class="sub">Harbor district index</p></div><div class="tools"><button type="button" class="sound" aria-label="Location finder sound" aria-pressed="true">Sound on</button><span class="code" aria-hidden="true">LF</span></div></header>
<div class="layout">
<div class="map">
<svg class="diagram" viewBox="0 0 360 240" preserveAspectRatio="none" aria-hidden="true">
<path class="park" d="M18 27h82v67H18zM195 132h57v66h-57z"/>
<path class="water" d="M0 188l55-8 46 12 60 17 57 4 55-20 34-40 17-52 36-3v142H0z"/>
<path class="blocks" d="M104 24h63v62h-63zM174 24h62v62h-62zM245 25h69v61h-69zM30 102h67v58H30zM105 102h62v72h-62zM174 103h72v26h-72zM253 100h54v56h-54zM101 181h72v16h-72z"/>
<path class="streets" d="M0 96h360M171 0v207M101 0v184M242 0v191M20 19h302M12 163h289M320 5v94l-20 47-32 41-38 22"/>
<path class="network" d="M0 77h68l25 32h110l57 54h45l55-29"/><path class="network alt" d="M167 0v72l41 37h112l40-32"/>
</svg>
<img class="map-image" alt="" hidden><svg class="match-layer" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg><div class="lens" aria-hidden="true"></div><div class="markers" role="group" aria-label="Locations on map"></div><span class="map-label" aria-hidden="true">Illustrative map · N ↑</span><span class="grid-label" aria-hidden="true">GRID</span>
</div>
<div class="panel">
<div class="search-deck"><div><label class="search-label micro" for="atlas-query">Filter locations</label>
<div class="search-row"><input id="atlas-query" type="search" placeholder="Name or district" autocomplete="off"><button class="clear" type="button" aria-label="Clear search" disabled>×</button></div>
</div><div class="reading micro"><b>00</b><span>Matches</span></div></div><div class="map-list"><ul class="results" aria-label="Matching locations"></ul><p class="empty" hidden>No locations match your search.</p></div>
</div></div>
<div class="ticket"><div class="ticket-copy" role="status"><div class="micro"></div><strong></strong><p></p></div></div>
</section>`;
    this.#audio=new Audio(asset('./finder-fix.wav'));this.#audio.preload='auto';this.#audio.volume=.43;
    this.#resize = new ResizeObserver(()=>this.#aim(this.#items.find(x=>x.id===this.#value)));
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
  connectedCallback(){
    if(this.hasAttribute('survey-demo'))this.mapImage=asset('./harbor-survey.webp');
    this.#resize.observe(this.shadowRoot.querySelector('.map'));this.#render();
  }
  disconnectedCallback(){this.#resize.disconnect();}
  #aim(selected){
    const r=this.shadowRoot, map=r.querySelector('.map'), lens=r.querySelector('.lens');
    const visible=selected&& ![...r.querySelectorAll('.locator')].find(n=>n.dataset.id===selected.id)?.hidden;
    lens.classList.toggle('has-location',Boolean(visible));
    r.querySelector('.grid-label').textContent=visible?'PIN '+selected.code:'GRID';
    if(!visible)return;
    lens.style.setProperty('--aim-x',selected.x+'%');lens.style.setProperty('--aim-y',selected.y+'%');
    const scale=2.05,w=map.clientWidth*scale,h=map.clientHeight*scale,k=lens.clientWidth/2;
    lens.style.setProperty('--lens-size',w+'px '+h+'px');
    lens.style.setProperty('--lens-position',(k-w*selected.x/100)+'px '+(k-h*selected.y/100)+'px');
  }
  get value(){return this.#value;}
  set value(id){const next=String(id??'');this.#value=this.#items.some(x=>x.id===next)?next:'';this.#sync();}
  set mapImage(url){
    const r=this.shadowRoot,img=r.querySelector('.map-image');
    if(url){img.src=String(url);img.hidden=false;}else{img.removeAttribute('src');img.hidden=true;}
    r.querySelector('.diagram').hidden=Boolean(url);
    const lens=r.querySelector('.lens');
    lens.style.removeProperty('--art');
    if(url){
      // Assign the calculated image URL as a quoted value, never as markup.
      lens.style.setProperty('--art','url('+JSON.stringify(img.src)+')');
    }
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
    const visible=new Set(this.#items.filter(x=>terms.every(term=>key(x.code+' '+x.name+' '+x.area+' '+x.detail).includes(term))).map(x=>x.id));
    for(const option of r.querySelectorAll('[data-result]'))option.hidden=!visible.has(option.dataset.result);
    r.querySelector('.empty').hidden=!!visible.size;
    r.querySelector('.empty').textContent=this.#items.length?'No locations match your search.':'No locations provided.';
    const ink=r.querySelector('.match-layer');
    ink.replaceChildren();
    if(query && visible.size){
      for(const point of this.#items.filter(x=>visible.has(x.id))){
        const ring=document.createElementNS('http://www.w3.org/2000/svg','ellipse');
        ring.setAttribute('cx',point.x);ring.setAttribute('cy',point.y);ring.setAttribute('rx','5');ring.setAttribute('ry','7');ring.setAttribute('class','match-ring');ink.append(ring);
      }
    }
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
    const hidden=selected&&[...r.querySelectorAll('.locator')].some(n=>n.dataset.id===selected.id&&n.hidden);
    r.querySelector('.reading b').textContent=String(count).padStart(2,'0');
    r.querySelector('.reading span').textContent=count===1?'Match':'Matches';
    r.querySelector('.ticket').dataset.picked=String(Boolean(selected));
    r.querySelector('.ticket .micro').textContent=selected?(hidden?'Selected · outside search':'Entrance notes · '+selected.code):`${count} ${count===1?'result':'results'}`;
    this.#aim(selected);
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
