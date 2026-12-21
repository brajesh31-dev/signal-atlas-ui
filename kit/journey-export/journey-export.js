const slip = new URL('./journey-slip.webp', import.meta.url).href;
const clean=(v,max)=>typeof v==='string'?v.trim().replace(/[\u0000-\u001f\u007f]+/g,' ').slice(0,max):'';
const css=`
:host{display:block;color:#173159;font:500 .91rem/1.44 system-ui}
*{box-sizing:border-box}button,input{font:inherit;color:inherit}
.panel{background:#f8fbff;border:1px solid #92a9cd;border-radius:.56rem;overflow:hidden}
header{display:flex;align-items:center;justify-content:space-between;gap:.5rem;padding:.67rem .83rem;background:#173d7b;color:#fff}
header span{font:730 .69rem ui-monospace,monospace;text-align:right}
.inner{display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.4fr);gap:.66rem;padding:.73rem .8rem}
.art{position:relative;min-height:7.4rem;overflow:hidden;background:#e1ecfa;border:1px solid #94add2;border-radius:.34rem}
.art img{position:absolute;width:100%;height:100%;object-fit:cover;object-position:center}
.art span{position:absolute;right:.36rem;bottom:.37rem;background:#fff7dd;padding:.23rem .37rem;font:750 .68rem ui-monospace,monospace;border:1px solid #ba9c59}
.card{min-width:0}.route{margin:0 0 .42rem;font-weight:780;overflow-wrap:anywhere}
ol{margin:.17rem 0 .45rem;padding-left:1.2rem;font-size:.79rem;overflow-wrap:anywhere}
.toggle{min-height:2.45rem;display:flex;align-items:center;gap:.33rem;font-size:.77rem;font-weight:700}.toggle input{accent-color:#1f5798;width:1.05rem;height:1.05rem}
.actions{display:flex;flex-wrap:wrap;gap:.35rem;margin-top:.25rem}
button{border:1px solid #2e5b98;border-radius:.28rem;background:#e4efff;color:#153d77;font-size:.8rem;font-weight:750;min-height:2.68rem;padding:.4rem .58rem;cursor:pointer}
button:disabled{opacity:.55;cursor:default}
:where(button,input):focus-visible{outline:2px solid #215ba4;outline-offset:2px}
.status{margin:.47rem 0 0;color:#3b5880;font-size:.77rem;overflow-wrap:anywhere}
@keyframes ticket{from{transform:translateX(.48rem);opacity:.7}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:no-preference){.art .ready{animation:ticket .25s ease-out both}}
@media(max-width:470px){.inner{grid-template-columns:minmax(0,1fr)}.art{min-height:6rem}.art img{object-position:center 54%}}
`;
class AtlasJourneyExport extends HTMLElement{
 #root=this.attachShadow({mode:'open'});#trip=null;#route;#legs;#notes;#status;#buttons;#stamp;
 connectedCallback(){
  if(this.#route)return;
  this.#root.innerHTML=`<style>${css}</style><section class="panel" aria-label="Journey export">
  <header><strong>Journey export</strong><span>LOCAL FILE</span></header><div class="inner">
  <div class="art"><img alt="" src="${slip}"><span aria-hidden="true">PREVIEW</span></div><div class="card">
  <p class="route"></p><ol aria-label="Journey legs"></ol><label class="toggle"><input type="checkbox"> Include supplied notes</label>
  <div class="actions"><button type="button" data-format="json">Download JSON</button><button type="button" data-format="txt">Download text</button></div>
  <p class="status" role="status"></p></div></div></section>`;
  const q=s=>this.#root.querySelector(s);this.#route=q('.route');this.#legs=q('ol');this.#notes=q('input');this.#status=q('.status');this.#buttons=q('.actions');this.#stamp=q('.art span');
  this.#buttons.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled)this.#download(b.dataset.format);});
  this.#render();
 }
 set journey(value){
  const from=clean(value?.origin,90),to=clean(value?.destination,90);
  if(!from||!to){this.#trip=null;if(this.#route)this.#render();return;}
  const legs=[];
  for(const l of Array.isArray(value?.legs)?value.legs:[]){
    const route=clean(l?.route,70),from=clean(l?.from,90),to=clean(l?.to,90);
    if(!route||!from||!to||legs.length>=30)continue;
    legs.push({route,from,to});
  }
  const notes=(Array.isArray(value?.notes)?value.notes.slice(0,12):[]).map(n=>clean(n,180)).filter(Boolean);
  this.#trip={origin:from,destination:to,legs,notes};if(this.#route)this.#render();
 }
 #render(){
  this.#route.textContent=this.#trip?this.#trip.origin+' → '+this.#trip.destination:'No journey supplied';
  this.#legs.replaceChildren(...(this.#trip?.legs||[]).map(l=>{
    const li=document.createElement('li');li.textContent=l.route+': '+l.from+' → '+l.to;return li;
  }));
  this.#legs.hidden=!this.#legs.children.length;this.#notes.checked=false;this.#notes.disabled=!this.#trip?.notes.length;
  for(const b of this.#buttons.children)b.disabled=!this.#trip;
  this.#status.textContent=this.#trip?'Files are made on this device. Nothing is sent.':'Supply an origin and destination to enable downloads.';
  this.#stamp.textContent='PREVIEW';
 }
 #download(format){
  if(!this.#trip||!['json','txt'].includes(format))return;
  const {origin,destination,legs,notes}=this.#trip,data={schema:'signal-atlas/journey-1',origin,destination,legs};
  if(this.#notes.checked&&notes.length)data.notes=notes;
  const out=format==='json'?JSON.stringify(data,null,2)+'\n':[
    'Journey: '+origin+' → '+destination,
    ...legs.map(l=>l.route+': '+l.from+' → '+l.to),
    ...(data.notes?['','Notes:',...data.notes.map(n=>'• '+n)]:[])
  ].join('\n')+'\n';
  const url=URL.createObjectURL(new Blob([out],{type:format==='json'?'application/json':'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.download='signal-atlas-journey.'+format;a.href=url;this.#root.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  this.#stamp.textContent=format==='json'?'JSON':'TEXT';this.#stamp.classList.remove('ready');void this.#stamp.offsetWidth;this.#stamp.classList.add('ready');
  this.#status.textContent=(format==='json'?'JSON':'Text')+' download requested. Nothing was sent.';
 }
}
if(!customElements.get('atlas-journey-export'))customElements.define('atlas-journey-export',AtlasJourneyExport);
