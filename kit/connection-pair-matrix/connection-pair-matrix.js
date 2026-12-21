const junction = new URL('./exchange-junction.webp', import.meta.url).href;
const label=v=>typeof v==='string'?v.trim():'';
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const states=new Map([['confirmed','Confirmed'],['unavailable','Unavailable'],['unknown','Not supplied']]);
const css=`
:host{display:block;color:#183159;font:500 .92rem/1.44 system-ui}
*{box-sizing:border-box}button{color:inherit;font:inherit}
.case{background:#f8fbff;border:1px solid #93a9cd;border-radius:.56rem;overflow:hidden}
header{display:flex;justify-content:space-between;align-items:center;gap:.55rem;padding:.68rem .82rem;background:#153a76;color:white}
header small{font:730 .69rem ui-monospace,monospace;overflow-wrap:anywhere;text-align:right}
.face{height:6.1rem;position:relative;overflow:hidden;background:#e4edf8}
.face img{width:100%;height:100%;object-fit:cover;object-position:center 51%}
.inner{padding:.66rem .8rem}
table{border-spacing:.2rem;width:100%;table-layout:fixed}
caption{text-align:left;color:#355275;font-size:.75rem;padding:0 .15rem .42rem}
th{font-size:.71rem;text-align:left;overflow-wrap:anywhere}
thead th:not(:first-child){text-align:center}
td{padding:0}button{width:100%;min-height:2.7rem;padding:.16rem .1rem;cursor:pointer;overflow-wrap:anywhere;font-size:.69rem;font-weight:730;background:#eaf0fa;border:1px solid #9cb1d1;border-radius:.23rem}
button[data-state=confirmed]{background:#e1f1f6;border-color:#7eacb8}
button[data-state=unavailable]{background:#fff6dc;border-color:#c3a958}
button[aria-pressed=true]{box-shadow:inset 0 -3px #234d8f;outline:1px solid #234d8f}
button:focus-visible{outline:2px solid #215ca5;outline-offset:2px}
.trace{margin-top:.6rem;display:flex;gap:.26rem;align-items:center;min-height:1.5rem}
.trace span{min-width:0;overflow-wrap:anywhere;font:700 .7rem ui-monospace,monospace}
.trace i{flex:1;min-width:.5rem;height:3px;background:#8ba6ce}
.trace[data-state=confirmed] i{background:#255393}
.trace[data-state=unknown] i,.trace[data-state=unavailable] i{background:repeating-linear-gradient(90deg,#8ba6ce 0 5px,transparent 5px 9px)}
.status{margin:.34rem 0 0;padding:.46rem .55rem;border-left:4px solid #9bafd0;background:#e9f1fd;overflow-wrap:anywhere}
@keyframes connect{from{transform:scaleX(.1)}to{transform:none}}
@media(prefers-reduced-motion:no-preference){.trace[data-state=confirmed] i{transform-origin:left;animation:connect .27s ease-out both}}
`;
const axis=rows=>{
  const list=[],seen=new Set();
  for(const raw of Array.isArray(rows)?rows:[]){
    const id=label(raw?.id),name=label(raw?.label),short=label(raw?.short);
    if(!slug.test(id)||!name||seen.has(id)||list.length===4)continue;
    seen.add(id);list.push({id,name,short:short||name});
  }
  return list;
};
class AtlasConnectionPairMatrix extends HTMLElement{
  #root=this.attachShadow({mode:'open'});#in=[];#out=[];#pairs=new Map();#selected='';#station='';#table;#name;#status;#trace;#left;#right;
  connectedCallback(){
    if(this.#table)return;
    this.#root.innerHTML=`<style>${css}</style><section class="case" aria-label="Connection pair matrix">
      <header><strong>Connection pair matrix</strong><small></small></header>
      <div class="face"><img alt="" src="${junction}"></div>
      <div class="inner"><table><caption>Arriving lines run down; onward lines run across.</caption><thead></thead><tbody></tbody></table>
      <div class="trace" aria-hidden="true" hidden><span></span><i></i><span></span></div><p class="status" role="status"></p></div>
    </section>`;
    const q=s=>this.#root.querySelector(s);
    this.#table=q('table');this.#name=q('header small');this.#status=q('.status');this.#trace=q('.trace');this.#left=q('.trace span:first-child');this.#right=q('.trace span:last-child');
    this.#table.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b||b.dataset.pair===this.#selected)return;
      this.#selected=b.dataset.pair;this.#paint(true);
    });this.#render();
  }
  set connections(input){
    this.#station=label(input?.station);this.#in=axis(input?.arrival);this.#out=axis(input?.onward);
    const ins=new Set(this.#in.map(r=>r.id)),outs=new Set(this.#out.map(r=>r.id)),pairs=new Map();
    for(const p of Array.isArray(input?.pairs)?input.pairs:[]){
      if(!ins.has(p?.from)||!outs.has(p?.to)||!states.has(p?.state))continue;
      const key=p.from+'/'+p.to, prior=pairs.get(key);
      if(prior){pairs.set(key,{state:'unknown',note:'Multiple records were supplied for this pair.'});continue;}
      pairs.set(key,{state:p.state,note:label(p.note)});
    }
    const [from,to]=this.#selected.split('/');
    if(!ins.has(from)||!outs.has(to))this.#selected='';
    this.#pairs=pairs;if(this.#table)this.#render();
  }
  #render(){
    const create=(tag,str='')=>{const n=document.createElement(tag);n.textContent=str;return n;};
    const head=create('tr');
    const corner=create('th','Arrive');corner.scope='col';head.append(corner);
    for(const r of this.#out){const h=create('th',r.short);h.scope='col';head.append(h);}
    this.#table.querySelector('thead').replaceChildren(head);
    this.#table.querySelector('tbody').replaceChildren(...this.#in.map(a=>{
      const tr=create('tr'),h=create('th',a.short);h.scope='row';tr.append(h);
      for(const b of this.#out){
        const key=a.id+'/'+b.id, state=this.#pairs.get(key)?.state||'unknown', td=create('td'), btn=create('button',states.get(state));
        btn.type='button';btn.dataset.pair=key;btn.dataset.state=state;btn.setAttribute('aria-label',a.name+' to '+b.name+': '+states.get(state));
        td.append(btn);tr.append(td);
      }return tr;
    }));
    this.#table.hidden=!this.#in.length||!this.#out.length;this.#name.textContent=this.#station||'STATION NOT SUPPLIED';this.#paint();
  }
  #paint(animate=false){
    for(const b of this.#table.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.pair===this.#selected));
    const [from,to]=this.#selected.split('/'),a=this.#in.find(x=>x.id===from),b=this.#out.find(x=>x.id===to);
    this.#trace.hidden=!a||!b;this.#trace.style.display=!a||!b?'none':'';
    if(!a||!b){this.#status.textContent=this.#table.hidden?'No connection matrix supplied.':'Pick a pair to read the supplied connection status.';return;}
    const p=this.#pairs.get(this.#selected)||{state:'unknown',note:''};
    this.#left.textContent=a.short;this.#right.textContent=b.short;
    if(animate){this.#trace.removeAttribute('data-state');void this.#trace.offsetWidth;}
    this.#trace.dataset.state=p.state;
    this.#status.textContent=a.name+' to '+b.name+': '+states.get(p.state)+'.'+(p.note?' '+p.note:'');
  }
}
if(!customElements.get('atlas-connection-pair-matrix'))customElements.define('atlas-connection-pair-matrix',AtlasConnectionPairMatrix);
