const meter = new URL('./clock-dial.webp', import.meta.url).href;
const validKey=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const text=v=>typeof v==='string'?v.trim():'';
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const day=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',month:'short',day:'numeric'});
const asTime=v=>{
  if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00Z$/.test(v))return null;
  const ms=Date.parse(v);return Number.isFinite(ms)&&new Date(ms).toISOString()===v.replace('Z','.000Z')?ms:null;
};
const describe=v=>day.format(v)+' · '+clock.format(v)+' UTC';
const css=`
:host{display:block;font:500 .92rem/1.45 system-ui;color:#173159}
*{box-sizing:border-box}select{font:inherit;color:inherit}
.panel{border:1px solid #90a7cb;border-radius:.58rem;overflow:hidden;background:#f8fbff}
.head{padding:.7rem .85rem;display:flex;justify-content:space-between;gap:.6rem;align-items:center;background:#1a407c;color:white}
.head span,.ref{font:750 .68rem ui-monospace,monospace}.shell{display:grid;grid-template-columns:minmax(7rem,.85fr) minmax(0,2fr);gap:.82rem;padding:.8rem .85rem}
.photo{position:relative;overflow:hidden;background:#e5edf8;border:1px solid #9eb2d1;border-radius:.35rem;align-self:stretch;min-height:8rem}
.photo img{width:100%;height:100%;position:absolute;object-fit:cover}
.photo span{position:absolute;left:.35rem;bottom:.35rem;padding:.28rem .4rem;background:#173663;color:white;font:750 .71rem ui-monospace,monospace}
label{display:grid;gap:.27rem;font-weight:710;font-size:.8rem}select{background:white;border:1px solid #708ebd;border-radius:.35rem;min-height:2.65rem;padding:.3rem .4rem;width:100%}
select:focus-visible{outline:2px solid #255ba9;outline-offset:2px}
.timeline{position:relative;height:1.6rem;margin:.8rem 0 .32rem;background:linear-gradient(#99afcf,#99afcf) center/100% 2px no-repeat}
.timeline i,.timeline b{display:block;position:absolute;top:.18rem;height:1.25rem}
.timeline i{left:50%;width:2px;background:#123766}
.timeline b{left:var(--actual,50%);width:10px;height:10px;top:.49rem;transform:translateX(-50%);border:2px solid #173c70;border-radius:50%;background:#f5ce57}
.timeline:not([data-ready]) b{display:none}
.timeline:not([data-ready]){opacity:.55}
@media(prefers-reduced-motion:no-preference){.timeline b{transition:left .31s cubic-bezier(.2,.7,.3,1)}}
.scale{display:flex;justify-content:space-between;font-size:.69rem;color:#3f5979}
dl{display:grid;grid-template-columns:1fr 1fr;margin:.7rem 0 .45rem;gap:.45rem}
dl>div{border-top:1px solid #a6bbd9;padding:.38rem .15rem;min-width:0}
dt{font-size:.73rem;font-weight:700}dd{margin:0;overflow-wrap:anywhere}
.status{margin:0;font-size:.8rem;font-weight:650;overflow-wrap:anywhere}
@media(max-width:510px){.shell{grid-template-columns:minmax(0,1fr);gap:.62rem}.photo{min-height:6rem}.photo img{object-position:50% 50%}}
`;
class AtlasDelaySnapshot extends HTMLElement{
  #root=this.attachShadow({mode:'open'});#stops=[];#route='';#key='';#select;#name;#planned;#estimated;#status;#point;#dial;
  connectedCallback(){
    if(this.#select)return;
    this.#root.innerHTML=`<style>${css}</style><section class="panel" aria-label="Delay snapshot">
      <div class="head"><strong>Delay snapshot</strong><span class="route"></span></div>
      <div class="shell"><div class="photo"><img alt="" src="${meter}"><span aria-hidden="true">TIME OFFSET</span></div>
      <div><label>Inspect stop<select></select></label>
      <div class="timeline" aria-hidden="true"><i></i><b></b></div>
      <div class="scale" aria-hidden="true"><span>15 min early</span><span>On time</span><span>15 min late</span></div>
      <dl><div><dt>Scheduled</dt><dd class="planned"></dd></div><div><dt>Estimated</dt><dd class="estimated"></dd></div></dl>
      <p class="status" role="status"></p></div></div></section>`;
    const q=s=>this.#root.querySelector(s);this.#select=q('select');this.#name=q('.route');this.#planned=q('.planned');
    this.#estimated=q('.estimated');this.#status=q('.status');this.#dial=q('.timeline');
    this.#select.addEventListener('change',()=>{this.#key=this.#select.value;this.#paint();});
    this.#options();
  }
  set snapshot(input){
    const previous=this.#key;const ids=new Set();const stops=[];
    for(const s of Array.isArray(input?.stops)?input.stops:[]){
      const id=text(s?.id),name=text(s?.label),planned=asTime(s?.scheduled);
      if(!validKey.test(id)||!name||ids.has(id)||planned===null)continue;
      ids.add(id);stops.push({id,name,planned,estimated:asTime(s.estimated),updated:asTime(s.updated)});
    }
    this.#route=text(input?.trip);this.#stops=stops;this.#key=ids.has(previous)?previous:stops[0]?.id||'';
    if(this.#select)this.#options();
  }
  #options(){
    this.#name.textContent=this.#route||'TRIP NOT SUPPLIED';
    this.#select.replaceChildren(...this.#stops.map(s=>new Option(s.name,s.id)));
    this.#select.value=this.#key;this.#select.disabled=!this.#stops.length;this.#paint();
  }
  #paint(){
    const s=this.#stops.find(x=>x.id===this.#key);
    this.#planned.textContent=s?describe(s.planned):'Not supplied';
    this.#estimated.textContent=s&&s.estimated!==null?describe(s.estimated):'Not supplied';
    this.#dial.toggleAttribute('data-ready',!!s&&s.estimated!==null);
    if(!s||s.estimated===null){this.#status.textContent=s?'No estimate for this stop.':'No stops supplied.';return;}
    const delta=(s.estimated-s.planned)/60000;
    this.#dial.style.setProperty('--actual',(50+(Math.max(-15,Math.min(15,delta))*3))+'%');
    const offset=delta===0?'On time':Math.abs(delta)+' min '+(delta>0?'late':'early');
    this.#status.textContent=offset+(s.updated!==null?' · estimate updated '+describe(s.updated):' · estimate update time not supplied');
  }
}
if(!customElements.get('atlas-delay-snapshot'))customElements.define('atlas-delay-snapshot',AtlasDelaySnapshot);
