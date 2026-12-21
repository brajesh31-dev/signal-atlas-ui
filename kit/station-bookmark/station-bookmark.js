const plate = new URL('./index-rack.webp', import.meta.url).href;
const token = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const css = `
:host{display:block;color:#142a51;font:500 .94rem/1.45 system-ui}
*{box-sizing:border-box}button,select{font:inherit;color:inherit}
.panel{background:#f9fbff;border:1px solid #9fb2d3;border-radius:.65rem;overflow:hidden}
.head{padding:.85rem 1rem;background:#1a4080;color:white;display:flex;gap:.5rem;align-items:baseline;justify-content:space-between}
.head strong{font-size:1rem}.head span{font:650 .7rem ui-monospace,monospace}
.rack{background:#eff4fb;position:relative;isolation:isolate;padding:.75rem 1rem;display:grid;gap:.55rem;margin:0;list-style:none}
.rack img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;z-index:-1;opacity:.72}
.slot{min-width:0;min-height:3.2rem;display:grid;grid-template-columns:2rem minmax(0,1fr) auto;align-items:stretch;gap:2px;padding:.2rem;border:1px solid #777f91;border-radius:.35rem;background:#d5dfeb;box-shadow:inset 0 2px 4px #1a2e5170,0 2px 4px #1a2e5144}
.slot b{display:grid;place-items:center;color:#203863;font:700 .75rem ui-monospace,monospace}
.slot button,.blank{padding:.38rem .55rem;min-height:2.6rem;border:1px solid transparent;text-align:left;border-radius:.25rem;overflow-wrap:anywhere}
.slot .take{background:#fcfdfe;box-shadow:inset 0 -2px #adc2e5;transform-origin:left center}
.slot .take:active:not(:disabled){transform:translateX(-4px)}
.slot .release{background:#fee164;text-align:center;font-size:.8rem;font-weight:740}
.slot .blank{background:#e9eff8;color:#425b84;display:flex;align-items:center;grid-column:span 2}
.entry{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:.55rem;padding:.75rem 1rem .25rem}
label{display:grid;gap:.2rem;font-size:.8rem;font-weight:700}
select, .save{display:block;max-width:100%;min-width:0;border:1px solid #7894c1;min-height:2.75rem;border-radius:.3rem;background:#f7faff;padding:.35rem .5rem}
.save{background:#244f95;color:white;font-weight:700}
button:not(:disabled){cursor:pointer}button:disabled{opacity:.55}
:where(button,select):focus-visible{outline:2px solid #174ca7;outline-offset:2px}
.status{margin:.55rem 1rem .8rem;min-height:1.4em;color:#304c75}
@keyframes seat{0%{transform:translateX(11px);opacity:.62}100%{transform:none;opacity:1}}
@media(prefers-reduced-motion:no-preference){.take.inserted{animation:seat .26s cubic-bezier(.2,.75,.25,1) both}}
@media(max-width:360px){.rack,.entry,.head{padding-inline:.6rem}.status{margin-inline:.6rem}.head span{font-size:.64rem}}
`;
class AtlasStationBookmark extends HTMLElement {
  #rs = this.attachShadow({mode:'open'});
  #stations = new Map();
  #saved = [];
  #ready = false;
  #slots; #select; #save; #status; #count;
  connectedCallback(){
    if(this.#ready)return;
    this.#ready=true;
    this.#rs.innerHTML=`<style>${css}</style><section class="panel" aria-label="Station bookmarks">
      <div class="head"><strong>Station bookmarks</strong><span class="count"></span></div>
      <div class="rack"><img src="${plate}" alt=""><ol class="slots" aria-label="Bookmark slots" style="display:grid;gap:.55rem;list-style:none;margin:0;padding:0"></ol></div>
      <div class="entry"><label>Station to save<select></select></label><button class="save" type="button">Save station</button></div>
      <p class="status" role="status"></p></section>`;
    this.#select=this.#rs.querySelector('select');this.#save=this.#rs.querySelector('.save');
    this.#status=this.#rs.querySelector('.status');this.#slots=this.#rs.querySelector('.slots');
    this.#count=this.#rs.querySelector('.count');
    this.#select.addEventListener('change',()=>this.#controls());
    this.#save.addEventListener('click',()=>{
      const id=this.#select.value;if(!this.#stations.has(id)||this.#saved.includes(id)||this.#saved.length>=3)return;
      const label=this.#stations.get(id);this.#saved.push(id);
      this.#render(id);
      (this.#save.disabled?this.#rs.querySelector('.take.inserted'):this.#save)?.focus();
      this.#status.textContent=`${label} saved.`;this.#notify();
    });
    this.#slots.addEventListener('click', e=>{
      const b=e.target.closest('button');if(!b)return;const id=b.dataset.id;
      if(!this.#saved.includes(id))return;
      if(b.classList.contains('take')){
        this.#status.textContent=`${this.#stations.get(id)} selected.`;
        this.dispatchEvent(new CustomEvent('atlas-station-select',{bubbles:true,composed:true,
          detail:{id,label:this.#stations.get(id)}}));return;
      }
      const i=this.#saved.indexOf(id);this.#saved.splice(i,1);this.#render();
      (this.#slots.children[Math.min(i,this.#saved.length-1)]?.querySelector('.release')??this.#select).focus();
      this.#status.textContent=`${this.#stations.get(id)} removed.`;this.#notify();
    });
    this.#render();
  }
  set stations(rows){
    const next=new Map();
    for(const r of Array.isArray(rows)?rows:[]){
      if(typeof r?.id==='string'&&token.test(r.id)&&typeof r.label==='string'&&r.label.trim()&&!next.has(r.id))
        next.set(r.id,r.label.trim());
    }
    this.#stations=next;this.#saved=this.#saved.filter(id=>next.has(id));
    if(this.#ready){this.#render();this.#status.textContent='';}
  }
  get bookmarks(){return [...this.#saved]}
  set bookmarks(ids){
    this.#saved=[...new Set(Array.isArray(ids)?ids:[])].filter(id=>this.#stations.has(id)).slice(0,3);
    if(this.#ready){this.#render();this.#status.textContent='';}
  }
  #notify(){
    this.dispatchEvent(new CustomEvent('atlas-bookmark-change',{bubbles:true,composed:true,detail:{ids:this.bookmarks}}));
  }
  #controls(){
    const empty=!this.#select.value;
    this.#save.disabled=empty||this.#saved.length>=3;
  }
  #render(inserted){
    const old=this.#select.value;
    this.#select.replaceChildren();
    const opts=[...this.#stations].filter(([id])=>!this.#saved.includes(id));
    const start=new Option(opts.length?'Choose a station':'No unsaved stations','');
    this.#select.add(start);
    for(const [id,name] of opts)this.#select.add(new Option(name,id));
    this.#select.value=opts.some(([id])=>id===old)?old:'';
    this.#select.disabled=this.#saved.length===3||!opts.length;
    this.#controls();
    this.#count.textContent=`${this.#saved.length} / 3 filed`;
    this.#slots.replaceChildren();
    for(let i=0;i<3;i++){
      const row=document.createElement('li');row.className='slot';
      const tab=document.createElement('b');tab.textContent=String(i+1).padStart(2,'0');tab.ariaHidden='true';row.append(tab);
      const id=this.#saved[i];
      if(id){
        const label=this.#stations.get(id);
        for(const [kind,action,name] of [['take',label,`Open ${label}`],['release','Remove',`Remove ${label}`]]){
          const b=document.createElement('button');b.type='button';b.dataset.id=id;
          b.className=kind+(kind==='take'&&id===inserted?' inserted':'');
          b.textContent=action;b.setAttribute('aria-label',name);row.append(b);
        }
      }else{
        const blank=document.createElement('span');blank.className='blank';blank.textContent='Empty slot';row.append(blank);
      }
      this.#slots.append(row);
    }
  }
}
if(!customElements.get('atlas-station-bookmark'))customElements.define('atlas-station-bookmark',AtlasStationBookmark);
