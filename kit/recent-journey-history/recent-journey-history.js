const plate = new URL('./ticket-outlet.webp', import.meta.url).href;
const format = new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'UTC'});
const key = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const waypoint = p => typeof p?.id==='string' && key.test(p.id) && typeof p.label==='string' && p.label.trim()
  ? {id:p.id,label:p.label.trim()} : null;
const css=`
:host{display:block;color:#183054;font:500 .94rem/1.4 system-ui}
*{box-sizing:border-box}button,input{font:inherit;color:inherit}
.panel{background:#fbfcff;border:1px solid #9aafd1;border-radius:.65rem;overflow:hidden}
.top{padding:.8rem 1rem;border-bottom:1px solid #9aafd1;background:#e9f0fb;display:flex;align-items:baseline;justify-content:space-between;gap:.5rem}
.top strong{font-size:1.05rem}.top span{font:700 .68rem ui-monospace,monospace;text-align:right}
.body{display:grid;align-items:start;grid-template-columns:minmax(0,1fr) minmax(0,.85fr);gap:.9rem;padding:1rem}
label{display:grid;gap:.25rem;font-weight:680;font-size:.82rem}
input{background:#fff;border:1px solid #6f87ae;border-radius:.3rem;padding:.5rem;min-width:0;width:100%;min-height:2.75rem}
ol{margin:.55rem 0 0;padding:0;list-style:none;display:grid;gap:.3rem}
button{cursor:pointer}.trip{width:100%;min-height:2.75rem;text-align:left;border:1px solid #b3c4df;border-radius:.25rem;background:#eef3fc;padding:.35rem .5rem;overflow-wrap:anywhere}
.trip strong,.trip time{display:block}.trip time{font-size:.72rem;color:#375178}
.trip[aria-pressed=true]{border-color:#224783;box-shadow:inset 4px 0 #284e92;background:#e2ebfa}
:where(input,button):focus-visible{outline:2px solid #2457a4;outline-offset:2px}
.plate{margin:0}.plate img{display:block;width:100%;height:6.5rem;object-fit:cover;object-position:50% 48%;border-radius:.4rem .4rem 0 0}
.stub{margin:.08rem auto 0;padding:.8rem;border:1px solid #b7b6ac;background:#fff9e9;position:relative;box-shadow:0 4px 9px #283d6320;overflow-wrap:anywhere}
.stub:before{content:'';position:absolute;inset:.23rem .25rem auto;border-top:1px dashed #aa9d80}
.stub strong{display:block;margin-top:.15rem}.stub p{margin:.23rem 0;font-size:.86rem}
.reuse{margin-top:.55rem;min-height:2.75rem;border:1px solid #856209;border-radius:.27rem;background:#f7d755;font-weight:760;padding:.35rem .6rem}
.status{margin:.65rem 0 0;min-height:1.3em;font-size:.8rem;color:#375178}
.empty{font-size:.8rem;color:#395c82}.empty:empty{display:none}
@keyframes feed{from{transform:translateY(-.45rem);opacity:.6}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:no-preference){.stub.feeding{animation:feed .28s cubic-bezier(.2,.75,.36,1) both}}
@media(max-width:550px){.body{grid-template-columns:minmax(0,1fr)}.plate img{height:5rem}}
`;
class AtlasRecentJourneyHistory extends HTMLElement {
  #root=this.attachShadow({mode:'open'});#rows=[];#active='';#search;#list;#stub;#status;#count;#empty;
  connectedCallback(){
    if(this.#search)return;
    this.#root.innerHTML=`<style>${css}</style><section class="panel" aria-label="Recent journeys">
      <div class="top"><strong>Recent journeys</strong><span class="count"></span></div>
      <div class="body"><div><label>Find a station or line<input type="search" autocomplete="off"></label>
        <ol aria-label="Journey records"></ol><p class="empty"></p></div>
        <figure class="plate"><img src="${plate}" alt=""><figcaption class="stub"></figcaption><p class="status" role="status"></p></figure>
      </div></section>`;
    this.#search=this.#root.querySelector('input');this.#list=this.#root.querySelector('ol');
    this.#stub=this.#root.querySelector('.stub');this.#status=this.#root.querySelector('.status');
    this.#count=this.#root.querySelector('.count');this.#empty=this.#root.querySelector('.empty');
    this.#search.addEventListener('input',()=>{this.#status.textContent='';this.#listRows();this.#renderStub();});
    this.#list.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      const row=this.#visible().find(r=>r.id===b.dataset.key);if(!row)return;
      if(this.#active===row.id)return;
      this.#active=row.id;this.#status.textContent='';
      for(const item of this.#list.querySelectorAll('button'))item.setAttribute('aria-pressed',String(item===b));
      this.#renderStub(true);
    });
    this.#stub.addEventListener('click',e=>{
      if(!e.target.closest('button'))return;
      const r=this.#visible().find(row=>row.id===this.#active);if(!r)return;
      this.#status.textContent='Journey draft requested. Nothing booked.';
      this.dispatchEvent(new CustomEvent('atlas-journey-reuse',{bubbles:true,composed:true,detail:{
        sourceId:r.id,from:{...r.from},to:{...r.to},line:r.line
      }}));
    });
    this.#listRows();this.#renderStub();
  }
  set journeys(values){
    const unique=new Set();
    const incoming=[];
    for(const item of Array.isArray(values)?values:[]){
      if(typeof item?.id!=='string'||!key.test(item.id)||unique.has(item.id))continue;
      const from=waypoint(item.from),to=waypoint(item.to);
      const at=item.departed;
      if(!from||!to||from.id===to.id||typeof at!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$/.test(at))continue;
      const when=Date.parse(at);if(!Number.isFinite(when)||new Date(when).toISOString().replace('.000Z','Z')!==at)continue;
      const line=typeof item.line==='string'?item.line.trim():'';
      unique.add(item.id);incoming.push({id:item.id,from,to,when,at,line});
    }
    this.#rows=incoming.sort((a,b)=>b.when-a.when);
    if(this.#search){this.#status.textContent='';this.#listRows();this.#renderStub();}
  }
  #visible(){
    const words=this.#search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return this.#rows.filter(r=>{const hay=[r.from.label,r.to.label,r.line].join(' ').toLowerCase();return words.every(w=>hay.includes(w));});
  }
  #listRows(){
    const matches=this.#visible();
    if(!matches.some(r=>r.id===this.#active))this.#active='';
    this.#count.textContent=`${matches.length} / ${this.#rows.length} shown`;
    this.#empty.textContent=matches.length?'':(this.#rows.length?'No journeys match this search.':'No recent journeys supplied.');
    this.#list.replaceChildren();
    for(const r of matches){
      const li=document.createElement('li'),b=document.createElement('button'),label=document.createElement('strong'),time=document.createElement('time');
      b.type='button';b.className='trip';b.dataset.key=r.id;b.setAttribute('aria-pressed',String(r.id===this.#active));
      label.textContent=`${r.from.label} → ${r.to.label}`;time.dateTime=r.at;time.textContent=`${format.format(r.when)} UTC`;
      b.append(label,time);li.append(b);this.#list.append(li);
    }
  }
  #renderStub(motion=false){
    this.#stub.classList.remove('feeding');this.#stub.replaceChildren();
    const r=this.#visible().find(row=>row.id===this.#active);
    if(!r){const p=document.createElement('p');p.textContent='Select a past journey to see its route.';this.#stub.append(p);return;}
    const title=document.createElement('strong'),line=document.createElement('p'),b=document.createElement('button');
    title.textContent=`${r.from.label} → ${r.to.label}`;
    line.textContent=r.line?`${r.line} · ${format.format(r.when)} UTC`:`${format.format(r.when)} UTC`;
    b.type='button';b.className='reuse';b.textContent='Use route in new draft';
    this.#stub.append(title,line,b);if(motion){void this.#stub.offsetWidth;this.#stub.classList.add('feeding');}
  }
}
if(!customElements.get('atlas-recent-journey-history'))customElements.define('atlas-recent-journey-history',AtlasRecentJourneyHistory);
