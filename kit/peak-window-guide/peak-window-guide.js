const tile = new URL('./week-plate.webp', import.meta.url).href;
const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const modes=new Map([['quiet','Typically quiet'],['steady','Typically steady'],['busy','Typically busy']]);
const asTime=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)?Number(t.slice(0,2))*60+Number(t.slice(3)):null;
const label=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
const css=`
:host{display:block;color:#17315a;font:500 .91rem/1.45 system-ui}
*{box-sizing:border-box}button{color:inherit;font:inherit}
.case{background:#f8fbff;border:1px solid #91aad0;border-radius:.54rem;overflow:hidden}
header{background:#153c7b;color:#fff;padding:.69rem .82rem;display:flex;align-items:center;justify-content:space-between;gap:.6rem}
header span{font:700 .68rem ui-monospace,monospace;text-align:right}
.face{height:5.6rem;background:#e6eef9;position:relative;overflow:hidden}
.face img{width:100%;height:100%;object-fit:cover;object-position:center}
.face p{margin:0;position:absolute;bottom:.45rem;left:.56rem;background:#fff;color:#153b75;border:1px solid #8ca8d0;padding:.3rem .43rem;font:740 .68rem ui-monospace,monospace}
.inner{padding:.7rem .82rem}.intro{margin:0 0 .45rem;font-size:.78rem;color:#365278;overflow-wrap:anywhere}
.days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:.22rem;margin-bottom:.6rem}
.days button{border:1px solid #8ea7cf;background:#fff;border-radius:.24rem;cursor:pointer;min-height:2.65rem;padding:.2rem .1rem;font-weight:750;font-size:.75rem}
.days button[aria-pressed=true]{background:#194684;border-color:#153762;color:white}
button:focus-visible{outline:2px solid #215ba9;outline-offset:2px}
.slots{list-style:none;padding:0;margin:0;display:grid;gap:.38rem}
.slots li{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.4rem;background:#fff;border:1px solid #a0b4d3;border-left:4px solid #7389a8;padding:.42rem .5rem;overflow-wrap:anywhere}
.slots li[data-band=quiet]{border-left-color:#38809a}.slots li[data-band=steady]{border-left-color:#3668a9}.slots li[data-band=busy]{border-left-color:#c89828;background:#fff9e8}
.notice{margin:.52rem 0 0;font-size:.79rem;color:#2d4c74}
@keyframes pin{from{transform:translateY(-.2rem);opacity:.68}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:no-preference){.slots li{animation:pin .24s ease-out both}}
`;
class AtlasPeakWindowGuide extends HTMLElement{
  #root=this.attachShadow({mode:'open'});#line='';#selected=0;#rows=new Map();#buttons;#list;#notice;#name;
  connectedCallback(){
    if(this.#buttons)return;
    this.#root.innerHTML=`<style>${css}</style><section class="case" aria-label="Peak window guide">
      <header><strong>Peak window guide</strong><span></span></header>
      <div class="face"><img alt="" src="${tile}"><p>RECURRING TRAVEL PATTERNS</p></div>
      <div class="inner"><p class="intro">Typical patterns from the supplied schedule, not live conditions.</p>
      <div class="days" role="group" aria-label="Choose day of week"></div><ul class="slots" aria-label="Reported periods"></ul>
      <p class="notice" role="status"></p></div></section>`;
    this.#buttons=this.#root.querySelector('.days');this.#list=this.#root.querySelector('.slots');
    this.#notice=this.#root.querySelector('.notice');this.#name=this.#root.querySelector('header span');
    this.#buttons.replaceChildren(...days.map((d,i)=>{
      const button=document.createElement('button');button.type='button';button.dataset.day=String(i);
      button.textContent=d.slice(0,3);button.setAttribute('aria-label',d);return button;
    }));
    this.#buttons.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b||Number(b.dataset.day)===this.#selected)return;
      this.#selected=Number(b.dataset.day);this.#paint();
    });this.#paint();
  }
  set guide(source){
    this.#line=typeof source?.line==='string'?source.line.trim():'';
    const rows=new Map();
    for(const p of Array.isArray(source?.periods)?source.periods:[]){
      const from=asTime(p?.from),until=p?.until==='24:00'?1440:asTime(p?.until),day=p?.day;
      if(!Number.isInteger(day)||day<1||day>7||from===null||until===null||from>=until)continue;
      const band=modes.has(p.band)?p.band:'unknown';const slots=rows.get(day)||[];
      slots.push({from,until,band});rows.set(day,slots);
    }
    for(const [day,list] of rows){
      list.sort((a,b)=>a.from-b.from||a.until-b.until);
      let end=-1,overlap=false;
      for(const row of list){if(row.from<end){overlap=true;break;}end=row.until;}
      rows.set(day,overlap?null:list);
    }
    this.#rows=rows;if(this.#buttons)this.#paint();
  }
  #paint(){
    this.#name.textContent=this.#line||'LINE NOT SUPPLIED';
    for(const b of this.#buttons.children)b.setAttribute('aria-pressed',String(Number(b.dataset.day)===this.#selected));
    const name=days[this.#selected],rows=this.#rows.get(this.#selected+1);
    this.#list.replaceChildren(...(rows||[]).map(r=>{
      const li=document.createElement('li'),time=document.createElement('strong'),state=document.createElement('span');
      li.dataset.band=r.band;time.textContent=label(r.from)+'–'+label(r.until);state.textContent=modes.get(r.band)||'Typical load not supplied';
      li.append(time,state);return li;
    }));
    this.#notice.textContent=rows===null?name+': overlapping periods supplied; no pattern shown.':rows?.length
      ?name+': '+rows.length+' reported period'+(rows.length===1?'':'s')+'. Unlisted times have no data.'
      :name+': no pattern supplied.';
  }
}
if(!customElements.get('atlas-peak-window-guide'))customElements.define('atlas-peak-window-guide',AtlasPeakWindowGuide);
