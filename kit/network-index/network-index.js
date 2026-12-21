const drawer = new URL('./alphabet-drawer.webp', import.meta.url).href;
const text=v=>typeof v==='string'?v.trim():'';
const key=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const normalize=v=>v.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const initial=v=>/^[a-z]/.test(normalize(v))?normalize(v)[0].toUpperCase():'#';
const names=new Intl.Collator('en',{sensitivity:'base',numeric:true});
const css=`
:host{display:block;color:#183259;font:500 .91rem/1.45 system-ui}
*{box-sizing:border-box}button,input{font:inherit;color:inherit}[hidden]{display:none!important}
.panel{border:1px solid #95add0;border-radius:.56rem;background:#f8fbff;overflow:hidden}
header{display:flex;align-items:center;justify-content:space-between;gap:.55rem;padding:.69rem .83rem;background:#173d7a;color:white}
header span{font:730 .69rem ui-monospace,monospace;text-align:right}
.face{height:5.8rem;overflow:hidden;background:#e6eff9}.face img{width:100%;height:100%;object-fit:cover;object-position:center 54%}
.inner{padding:.69rem .83rem}.search{display:grid;gap:.2rem;font-size:.77rem;font-weight:730}
.search input{width:100%;min-height:2.63rem;border:1px solid #7693bd;border-radius:.26rem;background:white;padding:.37rem .48rem}
.letters{display:flex;flex-wrap:wrap;gap:.22rem;margin:.47rem 0}.letters button{min-width:2.45rem;min-height:2.55rem;font-size:.76rem;font-weight:730}
button{border:1px solid #92aacd;border-radius:.26rem;background:white;cursor:pointer}
.letters button[aria-pressed=true]{background:#194886;color:white;border-color:#16396f}
:where(input,button,[tabindex]):focus-visible{outline:2px solid #205aa4;outline-offset:2px}
.count{font-size:.78rem;color:#3c5880;margin:.26rem 0}
.groups{margin:0;padding:0}.groups h3{font:760 .75rem ui-monospace,monospace;color:#224c89;margin:.46rem 0 .24rem}
.groups ul,.stops{list-style:none;padding:0;margin:0}
.groups button{width:100%;text-align:left;min-height:2.64rem;margin:0 0 .3rem;padding:.4rem .56rem;background:#fff;border-left:3px solid #789ac7;overflow-wrap:anywhere}
.groups button small{display:block;color:#3a597f}.details button{min-height:2.62rem;padding:.3rem .52rem;background:#e7effb;font-weight:730;font-size:.78rem}
.details h3{margin:.55rem 0 .15rem;font-size:1.17rem;overflow-wrap:anywhere}
.details p{margin:.1rem 0 .38rem;overflow-wrap:anywhere}
.stops li{padding:.36rem .5rem;border-bottom:1px solid #a7bad7;border-left:4px solid #245b9e;background:#fff;overflow-wrap:anywhere}
@keyframes tab{from{transform:translateY(.25rem);opacity:.7}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:no-preference){.details:not([hidden]) .content{animation:tab .24s ease-out both}}
`;
class AtlasNetworkIndex extends HTMLElement{
 #root=this.attachShadow({mode:'open'});#rows=[];#letter='';#selected='';#lookup;#search;#letters;#count;#groups;#detail;#title;#note;#stops;#index;
 connectedCallback(){
  if(this.#lookup)return;
  this.#root.innerHTML=`<style>${css}</style><section class="panel" aria-label="Network index">
  <header><strong>Network index</strong><span>ROUTE DIRECTORY</span></header>
  <div class="face"><img alt="" src="${drawer}"></div><div class="inner">
  <div class="index"><label class="search">Find a route or stop<input type="search" maxlength="100" autocomplete="off"></label>
  <div class="letters" role="group" aria-label="Filter by initial"></div><p class="count" role="status"></p><div class="groups"></div></div>
  <div class="details" hidden><button type="button">Back to index</button><div class="content">
  <h3 tabindex="-1"></h3><p></p><ul class="stops" aria-label="Listed stops"></ul></div></div></div></section>`;
  const q=s=>this.#root.querySelector(s);this.#lookup=q('input');this.#letters=q('.letters');this.#count=q('.count');this.#groups=q('.groups');this.#detail=q('.details');
  this.#title=q('.details h3');this.#note=q('.details p');this.#stops=q('.stops');this.#index=q('.index');
  this.#lookup.addEventListener('input',()=>this.#list());
  this.#letters.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;this.#letter=b.dataset.letter;
    for(const control of this.#letters.children)control.setAttribute('aria-pressed',String(control===b));this.#list();});
  this.#groups.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;this.#selected=b.dataset.route;this.#show(true);});
  this.#detail.querySelector('button').addEventListener('click',()=>{
    const old=this.#selected;this.#selected='';this.#show();
    const target=[...this.#groups.querySelectorAll('button')].find(b=>b.dataset.route===old);
    (target||this.#lookup).focus();
  });
  this.#render();
 }
 set network(payload){
  const seen=new Set();this.#rows=[];
  for(const r of Array.isArray(payload)?payload:[]){
    const id=text(r?.id),name=text(r?.label);
    if(!key.test(id)||!name||seen.has(id)||this.#rows.length>=200)continue;
    seen.add(id);const stops=(Array.isArray(r.stops)?r.stops.slice(0,50):[]).map(text).filter(Boolean);
    this.#rows.push({id,name,stops,note:text(r.note),letter:initial(name),search:normalize([name,...stops].join(' '))});
  }
  this.#rows.sort((a,b)=>names.compare(a.name,b.name));
  if(!seen.has(this.#selected))this.#selected='';
  if(this.#letter&&!this.#rows.some(r=>r.letter===this.#letter))this.#letter='';
  if(this.#lookup)this.#render();
 }
 #render(){
  const letters=[...new Set(this.#rows.map(r=>r.letter))].sort((a,b)=>a.localeCompare(b));
  this.#letters.replaceChildren(...['',...letters].map(letter=>{
   const b=document.createElement('button');b.type='button';b.dataset.letter=letter;b.textContent=letter||'All';
   b.setAttribute('aria-pressed',String(letter===this.#letter));return b;
  }));
  this.#list();this.#show();
 }
 #list(){
  const search=normalize(this.#lookup.value.trim());
  const found=this.#rows.filter(r=>(!this.#letter||r.letter===this.#letter)&&r.search.includes(search));
  this.#count.textContent=found.length?found.length+' route'+(found.length===1?'':'s')+' shown.':'No matching routes.';
  this.#groups.replaceChildren();
  const groups=new Map();
  for(const r of found){const g=groups.get(r.letter)||[];g.push(r);groups.set(r.letter,g);}
  for(const [letter,rows] of groups){
    const h=document.createElement('h3'),u=document.createElement('ul');h.textContent=letter;
    for(const r of rows){
      const li=document.createElement('li'),b=document.createElement('button'),strong=document.createElement('strong'),count=document.createElement('small');
      b.type='button';b.dataset.route=r.id;strong.textContent=r.name;count.textContent=r.stops.length?r.stops.length+' listed stop'+(r.stops.length===1?'':'s'):'No stops supplied';
      b.append(strong,count);li.append(b);u.append(li);
    }this.#groups.append(h,u);
  }
 }
 #show(focus=false){
  const r=this.#rows.find(x=>x.id===this.#selected);
  this.#detail.hidden=!r;this.#index.hidden=!!r;if(!r)return;
  this.#title.textContent=r.name;this.#note.textContent=r.note||'No additional details supplied.';
  this.#stops.replaceChildren(...r.stops.map(s=>{const li=document.createElement('li');li.textContent=s;return li;}));
  if(focus)this.#title.focus();
 }
}
if(!customElements.get('atlas-network-index'))customElements.define('atlas-network-index',AtlasNetworkIndex);
