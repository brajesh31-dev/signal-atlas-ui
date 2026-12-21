const foyer = new URL('./foyer-water-point.webp', import.meta.url).href;
const minuteOK = n => Number.isInteger(n) && n >= 0 && n < 1440;
const clock = n => [Math.floor(n / 60), n % 60].map(x=>String(x).padStart(2,'0')).join(':');
const hoursLabel = ({opens,closes}) => `${clock(opens)}–${clock(closes)}${opens>closes?' next day':''}`;

export class AtlasStationAmenities extends HTMLElement {
 #root=this.attachShadow({mode:'open'});
 #reports=[];
 #minute=null;
 #expanded=new Set();
 constructor(){
   super();
   this.#root.innerHTML = `<style>
    :host{display:block;color:#142a4d;font:500 .91rem/1.4 system-ui}
    *,*::before,*::after{box-sizing:border-box}section{background:#fafcff;border:1px solid #a4b7cf;overflow:hidden;border-radius:4px}
    .upper{display:grid;grid-template-columns:minmax(12rem,1fr) minmax(0,1.14fr);background:#e9f1fb;border-bottom:1px solid #acbfda;min-width:0}
    .label{padding:1rem 1rem .9rem;border-right:1px solid #b5c9e4}
    .eyebrow{margin:0 0 .4rem;font:740 .65rem/1.35 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.115em;color:#274c80}
    h2{font-weight:805;letter-spacing:-.055em;line-height:1.02;font-size:clamp(1.6rem,3.7vw,2.34rem);margin:0 0 .38rem}
    .reference{font-variant-numeric:tabular-nums;font-size:.78rem;margin:.25rem 0 0;color:#314f72}
    figure{position:relative;margin:0;min-height:7.5rem;display:grid;isolation:isolate}
    img{position:absolute;width:100%;height:100%;display:block;object-fit:cover;object-position:52% 55%}
    .filters{display:flex;flex-wrap:wrap;gap:.45rem .6rem;padding:.65rem .75rem .25rem}
    label{display:flex;align-items:center;gap:.45rem;padding:.28rem .66rem;min-height:44px;border:1px solid #a6bad6;border-radius:2px;background:#fff;font-weight:680;cursor:pointer;max-width:100%;overflow-wrap:anywhere}
    label:has(:checked){background:#e2edff;border-color:#315d9d}
    input{accent-color:#174c93;inline-size:1rem;block-size:1rem;flex:none}
    input:focus-visible,summary:focus-visible{outline:2px solid #1e5ba4;outline-offset:2px}
    p{margin:0}.count{margin:.3rem 0 0;padding:0 .8rem .5rem;font-size:.74rem;color:#355478}
    .sheets{padding:0 .75rem .72rem;display:grid;gap:.36rem}
    details{border:1px solid #b7c9e2;background:#fff;overflow:clip;border-left:3px solid #8197b7}
    details[data-state="scheduled-open"]{border-left-color:#204f90}
    details[data-state="unavailable"]{border-left-color:#946047}
    summary{touch-action:manipulation;display:grid;grid-template-columns:.75rem minmax(0,1fr) minmax(4rem,auto);align-items:center;gap:.5rem;min-height:47px;padding:.55rem .58rem;cursor:pointer;list-style:none}
    summary::-webkit-details-marker{display:none}summary::before{content:"";width:.43rem;height:.43rem;border-right:2px solid #315a92;border-bottom:2px solid #315a92;transform:rotate(-45deg);transition:transform .15s ease;align-self:center}
    details[open] summary::before{transform:rotate(45deg)}
    strong{overflow-wrap:anywhere}.status{font-size:.68rem;font-weight:720;text-align:right;color:#365479}
    .contents{font-size:.79rem;padding:.42rem .65rem .61rem 1.8rem;border-top:1px solid #d7e2f1;background:#f3f7fd;display:grid;gap:.22rem}
    .contents p{overflow-wrap:anywhere}
    @media(max-width:30rem){.upper{grid-template-columns:minmax(0,1fr) minmax(0,.75fr)}.label{padding:.8rem .68rem}.filters{gap:.37rem}label{font-size:.78rem;padding-inline:.44rem}.status{max-width:6.2rem}}
    @media(prefers-reduced-motion:reduce){*::before{transition:none!important}}
   </style>
   <section aria-label="Station amenities directory"><div class="upper">
    <div class="label"><p class="eyebrow">Concourse directory</p><h2>Station<br>amenities</h2><p class="reference"></p></div>
    <figure><img alt="" width="780" height="520" src="${foyer}"></figure></div>
   <div class="filters" role="group" aria-label="Filter amenities">
    <label><input type="checkbox" name="open"> Scheduled open</label>
    <label><input type="checkbox" name="stepfree"> Step-free route</label>
   </div><p role="status" class="count"></p><div class="sheets"></div></section>`;
   this.#root.querySelectorAll('input').forEach(input=>input.addEventListener('change',()=>this.#render()));
 }
 connectedCallback(){this.#render();}
 set amenities(records){
   const used=new Set();
   this.#reports=(Array.isArray(records)?records:[]).flatMap(r=>{
     if(typeof r?.id!=='string'||!r.id.trim()||used.has(r.id)||typeof r.name!=='string'||!r.name.trim())return [];
     used.add(r.id);
     const hours=r.hours==='all-day'?'all-day':Array.isArray(r.hours)?r.hours.flatMap(h=>
       minuteOK(h?.opens)&&minuteOK(h?.closes)&&h.opens!==h.closes?[{opens:h.opens,closes:h.closes}]:[]):null;
     return [{id:r.id,name:r.name,where:typeof r.where==='string'&&r.where.trim()?r.where:'Location not reported',
       stepFree:typeof r.stepFree==='boolean'?r.stepFree:null,hours:hours?.length===0?null:hours,
       availability:['available','unavailable'].includes(r.availability)?r.availability:null}];
   });
   this.#expanded=new Set([...this.#expanded].filter(id=>used.has(id)));
   this.#render();
 }
 set minute(value){this.#minute=minuteOK(value)?value:null;this.#render();}
 get minute(){return this.#minute;}
 #state(r){
   if(r.availability==='unavailable')return 'unavailable';
   if(r.availability!=='available')return 'availability-unknown';
   if(r.hours==='all-day')return 'scheduled-open';
   if(!r.hours)return 'hours-unknown';
   if(this.#minute===null)return 'time-unknown';
   return r.hours.some(({opens,closes})=>opens<closes?this.#minute>=opens&&this.#minute<closes:this.#minute>=opens||this.#minute<closes)?'scheduled-open':'scheduled-closed';
 }
 #render(){
   const select=this.#root.querySelector.bind(this.#root);
   const labels={'unavailable':'Reported unavailable','availability-unknown':'Availability unconfirmed','scheduled-open':'Scheduled open','scheduled-closed':'Outside listed hours','hours-unknown':'Hours unconfirmed','time-unknown':'Local time needed'};
   const open=select('[name=open]').checked, access=select('[name=stepfree]').checked;
   const list=this.#reports.map(r=>[r,this.#state(r)]).filter(([r,state])=>(!open||state==='scheduled-open')&&(!access||r.stepFree===true));
   select('.reference').textContent=this.#minute===null?'No local reference time':`Local reference · ${clock(this.#minute)}`;
   select('.count').textContent=list.length?`${list.length} of ${this.#reports.length} amenities shown`:(this.#reports.length?'No reported amenities match these filters.':'No amenities reported.');
   const listNode=select('.sheets');
   const focused=this.#root.activeElement?.closest('details')?.dataset.id;
   const rows=list.map(([r,state])=>{
     const detail=document.createElement('details'), summary=document.createElement('summary'), name=document.createElement('strong'), status=document.createElement('span'), body=document.createElement('div');
     detail.dataset.id=r.id;detail.dataset.state=state;detail.open=this.#expanded.has(r.id);
     name.textContent=r.name;status.textContent=labels[state];status.className='status';summary.append(name,status);
     body.className='contents';
     const hours=r.hours==='all-day'?'All day':r.hours?r.hours.map(hoursLabel).join(', '):'Not reported';
     for(const line of [`Location: ${r.where}`,`Listed hours: ${hours}`,r.stepFree===true?'Step-free route reported':r.stepFree===false?'Route is reported to require steps':'Step-free route not confirmed']){
       const lineNode=document.createElement('p');lineNode.textContent=line;body.append(lineNode);
     }
     detail.append(summary,body);detail.addEventListener('toggle',()=>{
       if(!detail.isConnected)return;
       if(detail.open)this.#expanded.add(r.id);else this.#expanded.delete(r.id);
     });return detail;
   });
   listNode.replaceChildren(...rows);
   if(focused)rows.find(d=>d.dataset.id===focused)?.querySelector('summary').focus();
 }
}
if(!customElements.get('atlas-station-amenities'))customElements.define('atlas-station-amenities',AtlasStationAmenities);
