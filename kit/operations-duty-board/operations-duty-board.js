const rail = new URL('./duty-card-rail.webp', import.meta.url).href;
const str=v=>typeof v==='string'?v.trim():'';
const idPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const minutes=v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)?Number(v.slice(0,2))*60+Number(v.slice(3)):null;
const css=`
:host{display:block;color:#173258;font:500 .91rem/1.44 system-ui}
*{box-sizing:border-box}select{font:inherit;color:inherit}
.panel{border:1px solid #92a9cd;border-radius:.57rem;overflow:hidden;background:#f8fbff}
header{display:flex;align-items:center;justify-content:space-between;gap:.5rem;padding:.68rem .85rem;background:#153c7a;color:#fff}
header span{font:740 .68rem ui-monospace,monospace;text-align:right}
.photo{display:block;position:relative;height:5.8rem;overflow:hidden;background:#e7eff9}
.photo img{height:100%;width:100%;object-fit:cover;object-position:center 49%}
.inner{padding:.66rem .82rem}
.intro{margin:0 0 .48rem;font-size:.78rem;color:#395578}
.slot{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(8rem,1fr);gap:.48rem;align-items:center;background:#fff;border:1px solid #a5b8d8;border-left:4px solid #8ba0bd;margin:0 0 .45rem;padding:.43rem .53rem;overflow-wrap:anywhere}
.slot[data-filled]{border-left-color:#255693}.slot strong,.slot small{display:block}
.slot small{color:#405d81}.slot select{width:100%;min-height:2.62rem;border:1px solid #7590bc;border-radius:.3rem;padding:.25rem .4rem;background:#f8fbff}
select:focus-visible{outline:2px solid #235ca8;outline-offset:2px}
.status{padding:.47rem .55rem;background:#e9f1fd;border-left:4px solid #7190bf;margin:.48rem 0 0;overflow-wrap:anywhere}
.status[data-conflict]{background:#fff6dd;border-color:#c7a542}
@keyframes seat{from{transform:translateX(-.3rem);opacity:.77}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:no-preference){.slot.seat{animation:seat .25s ease-out both}}
@media(max-width:450px){.slot{grid-template-columns:minmax(0,1fr);gap:.35rem}}
`;
class AtlasOperationsDutyBoard extends HTMLElement{
 static formAssociated=true;
 #internals=this.attachInternals();#root=this.attachShadow({mode:'open'});#crews=new Map();#slots=[];#values=new Map();#initial=new Map();#disabled=false;#list;#status;
 connectedCallback(){
   if(this.#list)return;
   this.#root.innerHTML=`<style>${css}</style><section class="panel" aria-label="Operations duty board">
   <header><strong>Operations duty board</strong><span>LOCAL DRAFT</span></header><div class="photo"><img src="${rail}" alt=""></div>
   <div class="inner"><p class="intro">Assign draft coverage. A crew cannot cover overlapping periods.</p>
   <div class="list"></div><p class="status" role="status"></p></div></section>`;
   this.#list=this.#root.querySelector('.list');this.#status=this.#root.querySelector('.status');
   this.#list.addEventListener('change',e=>{
      e.stopPropagation();const el=e.target;if(this.#disabled||!el.matches('select'))return;
      const row=this.#slots.find(x=>x.id===el.dataset.id);if(!row)return;
      const value=el.value;if(value&&!this.#crews.has(value)){el.value=this.#values.get(row.id)||'';return;}
      const old=this.#values.get(row.id)||'';if(old===value)return;
      const clash=value&&this.#conflict(row,value,this.#values);
      if(clash){
        el.value=old;this.#show(this.#crews.get(value)+' already covers '+clash.label+' during this period. Draft unchanged.',true);return;
      }
      if(value)this.#values.set(row.id,value);else this.#values.delete(row.id);
      const card=el.closest('.slot');card.toggleAttribute('data-filled',!!value);card.classList.remove('seat');void card.offsetWidth;card.classList.add('seat');
      this.#sync();this.#show();this.dispatchEvent(new Event('change',{bubbles:true,composed:true}));
   });
   this.#render();
 }
 set roster(input){
    this.#crews=new Map();this.#slots=[];this.#initial=new Map();
    for(const raw of Array.isArray(input?.crews)?input.crews:[]){
      const id=str(raw?.id),name=str(raw?.label);
      if(idPattern.test(id)&&name&&!this.#crews.has(id))this.#crews.set(id,name);
    }
    const seen=new Set();
    for(const raw of Array.isArray(input?.slots)?input.slots:[]){
      const id=str(raw?.id),name=str(raw?.label),start=minutes(raw?.start),end=raw?.end==='24:00'?1440:minutes(raw?.end);
      if(!idPattern.test(id)||!name||seen.has(id)||start===null||end===null||end<=start)continue;
      seen.add(id);const row={id,label:name,start,end,display:raw.start+'–'+raw.end};
      const crew=str(raw.crew);
      if(this.#crews.has(crew)&&!this.#conflict(row,crew,this.#initial))this.#initial.set(id,crew);
      this.#slots.push(row);
    }
    this.#values=new Map(this.#initial);this.#sync();if(this.#list)this.#render();
 }
 get value(){return Object.fromEntries(this.#slots.filter(s=>this.#values.has(s.id)).map(s=>[s.id,this.#values.get(s.id)]));}
 formResetCallback(){this.#values=new Map(this.#initial);this.#sync();if(this.#list)this.#render();}
 formDisabledCallback(disabled){this.#disabled=disabled;this.#sync();if(this.#list)for(const el of this.#list.querySelectorAll('select'))el.disabled=disabled;}
 #conflict(row,crew,values){return this.#slots.find(s=>s.id!==row.id&&values.get(s.id)===crew&&row.start<s.end&&s.start<row.end);}
 #sync(){this.#internals.setFormValue(this.#disabled||!this.#values.size?null:JSON.stringify(this.value));}
 #show(message='',conflict=false){
    this.#status.toggleAttribute('data-conflict',conflict);
    this.#status.textContent=message||(this.#slots.length?this.#values.size+' of '+this.#slots.length+' periods covered in this draft. Nothing assigned.':'No coverage periods supplied.');
 }
 #render(){
    this.#list.replaceChildren(...this.#slots.map(row=>{
       const card=document.createElement('label'),copy=document.createElement('span'),name=document.createElement('strong'),time=document.createElement('small'),select=document.createElement('select');
       card.className='slot';card.toggleAttribute('data-filled',this.#values.has(row.id));name.textContent=row.label;time.textContent=row.display;
       select.dataset.id=row.id;select.disabled=this.#disabled;
       select.append(new Option('Unassigned',''),...[...this.#crews].map(([id,title])=>new Option(title,id)));
       select.value=this.#values.get(row.id)||'';copy.append(name,time);card.append(copy,select);return card;
    }));this.#show();
 }
}
if(!customElements.get('atlas-operations-duty-board'))customElements.define('atlas-operations-duty-board',AtlasOperationsDutyBoard);
