const holder = new URL('./leaflet-holder.webp', import.meta.url).href;
const format=[
  {id:'station',label:'Station information',index:'01'},
  {id:'access',label:'Accessibility',index:'02'},
  {id:'help',label:'Help and service updates',index:'03'}
];
const validId=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const hrefFor=value=>{
  if(typeof value!=='string')return null;
  if(/^#[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value))return value;
  try{
    const u=new URL(value);
    return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;
  }catch{return null}
};
const css=`
:host{display:block;color:#1a3156;font:500 .94rem/1.4 system-ui}
*{box-sizing:border-box}
.sheet{border:1px solid #9badcc;background:#fbfcff;border-radius:.65rem;overflow:hidden}
.head{padding:.85rem 1rem;background:#1b437f;color:#fff;display:flex;gap:.55rem;justify-content:space-between;align-items:baseline}
.head span{font:720 .67rem ui-monospace,monospace;text-align:right}
.body{display:grid;grid-template-columns:10rem minmax(0,1fr);gap:.85rem;padding:.85rem 1rem;align-items:start}
.plate{margin:0;background:#ebeef4;border:1px solid #a0b2d1;border-radius:.35rem;overflow:hidden}
.plate img{width:100%;height:8rem;display:block;object-fit:cover;object-position:46% 50%}
.plate p{margin:0;padding:.4rem .5rem;color:#3b577b;font-size:.76rem}
details{border:1px solid #9db2d4;border-radius:.35rem;overflow:hidden}
details+details{margin-top:.4rem}
summary{min-height:2.75rem;padding:.5rem .68rem;background:#eef3fb;cursor:pointer;font-weight:740;font-size:.91rem}
summary b{font:740 .7rem ui-monospace,monospace;margin-left:.3rem;margin-right:.45rem;color:#41619a}
details[open] summary{background:#deebfb}
.links{list-style:none;padding:0;margin:0}
.links li+li{border-top:1px solid #e0e9f6}
.links a{display:block;color:#174585;padding:.5rem .72rem .52rem 1.2rem;min-height:2.7rem;overflow-wrap:anywhere}
.links a strong{display:block;text-decoration:underline;text-underline-offset:.15em}
.links a span{display:block;font-size:.76rem;text-decoration:none;color:#3e587b}
.links a:focus-visible,summary:focus-visible{outline:2px solid #2458ac;outline-offset:-2px}
.empty{margin:.4rem 0;color:#456185;font-size:.86rem}
@keyframes leaflet{from{transform:translateY(-4px);opacity:.58}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:no-preference){details[open] ul{animation:leaflet .2s ease-out both}}
@media(max-width:500px){.body{grid-template-columns:minmax(0,1fr);gap:.62rem}.plate{display:grid;grid-template-columns:7.5rem minmax(0,1fr);align-items:center}.plate img{height:3.3rem}}
`;
class AtlasLocalResourceSheet extends HTMLElement{
  #root=this.attachShadow({mode:'open'});#resources=[];#groups;#count;#ready=false;
  connectedCallback(){
    if(this.#ready)return;
    this.#ready=true;
    this.#root.innerHTML=`<style>${css}</style><section class="sheet" aria-label="Local resources">
      <div class="head"><strong>Local resources</strong><span>STATION LEAFLETS</span></div>
      <div class="body"><div class="plate"><img src="${holder}" alt=""><p class="count"></p></div><div class="groups"></div></div>
    </section>`;
    this.#groups=this.#root.querySelector('.groups');
    this.#count=this.#root.querySelector('.count');
    this.#render();
  }
  set resources(rows){
    const ids=new Set();this.#resources=[];
    for(const rec of Array.isArray(rows)?rows:[]){
      if(typeof rec?.id!=='string'||!validId.test(rec.id)||ids.has(rec.id)||
         typeof rec.label!=='string'||!rec.label.trim()||!format.some(g=>g.id===rec.category))continue;
      const href=hrefFor(rec.href);if(!href)continue;
      ids.add(rec.id);this.#resources.push({id:rec.id,category:rec.category,href,label:rec.label.trim(),
        note:typeof rec.note==='string'?rec.note.trim():''});
    }
    if(this.#ready)this.#render();
  }
  #render(){
    const open=this.#groups.querySelector('details[open]')?.dataset.key;
    const focus=this.#root.activeElement;
    const previous=focus?.closest('details')?.dataset.key;
    const linkId=focus?.dataset.id;
    this.#groups.replaceChildren();
    const total=this.#resources.length;
    this.#count.textContent=`${total} ${total===1?'resource':'resources'} supplied`;
    if(!total){
      const p=document.createElement('p');p.className='empty';p.textContent='No resource links supplied.';
      this.#groups.append(p);return;
    }
    for(const g of format){
      const rows=this.#resources.filter(r=>r.category===g.id);
      if(!rows.length)continue;
      const details=document.createElement('details');details.name='atlas-resource-deck';details.dataset.key=g.id;
      details.open=open===g.id;
      const summary=document.createElement('summary'),number=document.createElement('b'),list=document.createElement('ul');
      number.textContent=g.index;number.ariaHidden='true';summary.append(number,document.createTextNode(g.label));
      list.className='links';
      for(const r of rows){
        const li=document.createElement('li'),a=document.createElement('a'),strong=document.createElement('strong');
        a.setAttribute('href',r.href);a.dataset.id=r.id;strong.textContent=r.label;a.append(strong);
        if(r.note){const n=document.createElement('span');n.textContent=r.note;a.append(n);}
        li.append(a);list.append(li);
      }
      details.append(summary,list);this.#groups.append(details);
    }
    if(previous){
      const same=[...this.#groups.querySelectorAll('details')].find(d=>d.dataset.key===previous);
      const link=same?.open?[...same.querySelectorAll('a')].find(a=>a.dataset.id===linkId):null;
      (link??same?.querySelector('summary')??this.#groups.querySelector('summary'))?.focus();
    }
  }
}
if(!customElements.get('atlas-local-resource-sheet'))customElements.define('atlas-local-resource-sheet',AtlasLocalResourceSheet);
