const points = new URL('./diversion-points.webp', import.meta.url).href;
const key=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const str=v=>typeof v==='string'?v.trim():'';
const accessLabels={confirmed:'Step-free confirmed',unknown:'Step-free not confirmed',unavailable:'Not step-free'};
const css=`
:host{display:block;color:#162e55;font:500 .92rem/1.45 system-ui}
*{box-sizing:border-box}button,input{font:inherit;color:inherit}fieldset{min-width:0}
.panel{border:1px solid #90a8cf;border-radius:.58rem;overflow:hidden;background:#f7faff}
.head{background:#153a76;color:white;display:flex;justify-content:space-between;gap:.7rem;padding:.64rem .87rem}
.head span{font:700 .67rem ui-monospace,monospace;align-self:center;text-align:right}
.plate{width:100%;min-height:8rem;aspect-ratio:3.8;position:relative;overflow:hidden;background:#e8eff9;border-bottom:1px solid #a6b8d2}
.plate img{position:absolute;width:100%;height:100%;object-fit:cover;object-position:center 51%}
.diagram{position:absolute;inset:auto .55rem .5rem auto;width:min(11.4rem,60%);background:#f8fbff;border:1px solid #7493bf;border-radius:.25rem;padding:.2rem}
.diagram path{fill:none;stroke:#88a4cb;stroke-width:4;stroke-linejoin:round}
.diagram path.active{stroke:#194f9b;stroke-width:5}.diagram circle{fill:#f0c94f;stroke:#133d78;stroke-width:2}
.diagram text{fill:#193e78;font:700 9px ui-monospace,monospace}
.inner{padding:.7rem .85rem}.disruption{margin:0 0 .65rem;overflow-wrap:anywhere}
.filter{display:flex;align-items:center;gap:.45rem;min-height:2.7rem;font-weight:680}.filter input{accent-color:#235ca4;width:1.15rem;height:1.15rem}
fieldset{border:0;padding:0;margin:0}legend{font-size:.79rem;font-weight:760;margin-bottom:.45rem}
.route{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:.58rem;padding:.48rem .55rem;margin-bottom:.37rem;border:1px solid #a0b4d4;border-radius:.29rem;background:#fdfdff;cursor:pointer}
.route:has(:checked){border-color:#406dae;box-shadow:inset 4px 0 #224f94;background:#e8f1ff}
.route input{width:1.1rem;height:1.1rem;accent-color:#235ca4}
.route strong,.route small{display:block;overflow-wrap:anywhere}.route small{color:#375574}
.badge{font:700 .68rem ui-monospace,monospace}.empty[hidden]{display:none}
.status{margin:.55rem 0 0;padding:.48rem .55rem;border-left:4px solid #d3ad37;background:#fff8e2;overflow-wrap:anywhere}
:where(input):focus-visible{outline:2px solid #194f9b;outline-offset:3px}
@keyframes engage{from{stroke-dasharray:0 220}to{stroke-dasharray:220 0}}
@media(prefers-reduced-motion:no-preference){.diagram path.active{animation:engage .34s cubic-bezier(.19,.65,.32,1) both}}
`;
class AtlasRerouteSelector extends HTMLElement{
  static formAssociated=true;
  #internals=this.attachInternals();#root=this.attachShadow({mode:'open'});#routes=[];#selected='';#initial='';#notice='';#only=false;#disabled=false;
  #filter;#list;#disruption;#status;#empty;#diagram;
  connectedCallback(){
    if(this.#list)return;
    this.#root.innerHTML=`<style>${css}</style><section class="panel" aria-label="Reroute selector">
    <div class="head"><strong>Reroute selector</strong><span>DIVERSION POINTS</span></div>
    <div class="plate"><img alt="" src="${points}"><svg class="diagram" viewBox="0 0 164 75" aria-hidden="true"></svg></div>
    <div class="inner"><p class="disruption"></p><label class="filter"><input type="checkbox"> Show confirmed step-free only</label>
    <fieldset><legend>Replacement itineraries</legend><div class="choices"></div><p class="empty" hidden>No matching alternatives supplied.</p></fieldset>
    <p class="status" role="status"></p></div></section>`;
    this.#filter=this.#root.querySelector('.filter input');this.#list=this.#root.querySelector('.choices');this.#disruption=this.#root.querySelector('.disruption');
    this.#status=this.#root.querySelector('.status');this.#diagram=this.#root.querySelector('svg');this.#empty=this.#root.querySelector('.empty');
    this.#filter.addEventListener('change',e=>{e.stopPropagation();if(this.#disabled)return;this.#only=this.#filter.checked;if(!this.#visible().some(r=>r.id===this.#selected)&&this.#selected){
      this.#selected='';this.#sync();this.#render();this.#emit();return;
    }this.#render();});
    this.#list.addEventListener('change',e=>{e.stopPropagation();if(this.#disabled||!e.target.checked||!this.#visible().some(r=>r.id===e.target.value)||this.#selected===e.target.value)return;
      this.#selected=e.target.value;this.#sync();this.#paint();this.#emit();});
    this.#render();
  }
  set reroutes(input){
    const ids=new Set();this.#routes=[];
    for(const raw of Array.isArray(input?.alternatives)?input.alternatives:[]){
      const id=str(raw?.id),label=str(raw?.label),via=str(raw?.via),minutes=raw?.minutes;
      if(!key.test(id)||ids.has(id)||!label||!via||!Number.isInteger(minutes)||minutes<1||minutes>1440||this.#routes.length===5)continue;
      const access=Object.hasOwn(accessLabels,raw.access)?raw.access:'unknown';ids.add(id);this.#routes.push({id,label,via,minutes,access});
    }
    this.#notice=str(input?.disruption);this.#initial=ids.has(input?.selected)?input.selected:'';
    this.#only=false;this.#selected=this.#initial;this.#sync();if(this.#list)this.#render();
  }
  get value(){return this.#selected}
  formResetCallback(){this.#only=false;this.#selected=this.#initial;this.#sync();if(this.#list)this.#render();}
  formDisabledCallback(disabled){this.#disabled=disabled;this.#sync();if(this.#list){this.#filter.disabled=disabled;for(const input of this.#list.querySelectorAll('input'))input.disabled=disabled;}}
  #visible(){return this.#only?this.#routes.filter(r=>r.access==='confirmed'):this.#routes;}
  #sync(){this.#internals.setFormValue(!this.#disabled&&this.#selected?this.#selected:null);}
  #emit(){this.dispatchEvent(new Event('change',{bubbles:true,composed:true}));}
  #render(){
    this.#filter.checked=this.#only;this.#filter.disabled=this.#disabled;
    this.#disruption.textContent=this.#notice||'No disruption details supplied.';
    const routes=this.#visible();this.#empty.hidden=routes.length>0;
    this.#list.replaceChildren(...routes.map(r=>{
      const label=document.createElement('label'),radio=document.createElement('input'),copy=document.createElement('span');
      const name=document.createElement('strong'),note=document.createElement('small'),time=document.createElement('span');
      label.className='route';radio.type='radio';radio.name='alternative';radio.value=r.id;radio.checked=r.id===this.#selected;radio.disabled=this.#disabled;
      name.textContent=r.label;note.textContent=r.via+' · '+accessLabels[r.access];time.className='badge';time.textContent=r.minutes+' min';
      copy.append(name,note);label.append(radio,copy,time);return label;
    }));this.#paint();
  }
  #paint(){
    const routes=this.#visible(),chosen=routes.find(r=>r.id===this.#selected);
    this.#status.textContent=chosen?chosen.label+' selected for this itinerary. Not booked.':'No replacement itinerary selected.';
    const svgNS='http://www.w3.org/2000/svg',node=(type,attrs)=>{const el=document.createElementNS(svgNS,type);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;};
    this.#diagram.replaceChildren();
    routes.forEach((r,i)=>{
      const y=10+i*(54/Math.max(1,routes.length-1));
      const path=node('path',{d:`M8 37 H36 Q47 37 55 ${(37+y)/2} Q63 ${y} 75 ${y} H124`,class:r===chosen?'active':''});
      this.#diagram.prepend(path);
      const text=node('text',{x:130,y:y+3});text.textContent=String(i+1);this.#diagram.append(text);
      if(r===chosen){this.#diagram.append(node('circle',{cx:122,cy:y,r:4}));}
    });
  }
}
if(!customElements.get('atlas-reroute-selector'))customElements.define('atlas-reroute-selector',AtlasRerouteSelector);
