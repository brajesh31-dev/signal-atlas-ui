const enamel = new URL('./legend-enamel.webp', import.meta.url).href;
const layers=[
 ['rail','Rail service','Solid line','M 15 89 H 53 Q 62 89 69 76 L 91 46 H 146'],
 ['shuttle','Replacement shuttle','Dashed line','M 20 38 H 55 L 78 57 L 109 79 H 146'],
 ['transfer','Transfer points','Rings','']
];
const css=`
:host{display:block;color:#153158;font:500 .91rem/1.43 system-ui}
*{box-sizing:border-box}input{font:inherit;color:inherit}
.panel{background:#f8fbff;border:1px solid #93a9ce;border-radius:.56rem;overflow:hidden}
header{display:flex;align-items:center;justify-content:space-between;gap:.5rem;padding:.68rem .85rem;background:#163d7b;color:white}
header span{font:730 .69rem ui-monospace,monospace;text-align:right}
.body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.55rem;padding:.73rem .82rem}
.figure{margin:0;position:relative;isolation:isolate;min-height:8.8rem;border:1px solid #8ea8cf;border-radius:.34rem;overflow:hidden;background:#e7eff9}
.figure img{display:block;width:100%;height:2.5rem;object-fit:cover;object-position:center 46%;border-bottom:1px solid #9bb2d3}
.figure svg{display:block;width:100%;height:auto;background:#f8fbff}
.rail,.shuttle{fill:none;stroke:#1d4c90;stroke-width:5;stroke-linecap:round;stroke-linejoin:round}.shuttle{stroke:#876415;stroke-dasharray:8 6}
.transfer{stroke:#204c92;fill:#fff;stroke-width:3}
@keyframes reveal{from{opacity:0;transform:translateY(.18rem)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:no-preference){.visible{animation:reveal .24s ease-out both}}
fieldset{min-width:0;border:0;padding:0;margin:0}legend{font-size:.76rem;font-weight:740;margin-bottom:.25rem}
label{display:grid;grid-template-columns:auto minmax(0,1fr);gap:.36rem;align-items:center;border-bottom:1px solid #b5c6de;min-height:2.72rem;padding:.32rem .14rem;cursor:pointer}
label input{accent-color:#235793;width:1.08rem;height:1.08rem}label strong,label small{display:block}label small{color:#3a557e}
input:focus-visible{outline:2px solid #1958a2;outline-offset:2px}
figcaption{background:#e6effbd9;padding:.3rem .45rem;font-size:.73rem;color:#35537a}
.status{margin:.44rem 0 0;color:#385781;font-size:.76rem;overflow-wrap:anywhere}
@media(max-width:465px){.body{grid-template-columns:minmax(0,1fr)}.figure svg{max-height:8.8rem}}
`;
class AtlasServiceLegend extends HTMLElement{
 static formAssociated=true;
 #internals=this.attachInternals();#root=this.attachShadow({mode:'open'});#available=new Set(layers.map(r=>r[0]));#initial=new Set(this.#available);#visible=new Set(this.#initial);#disabled=false;#fields;#status;#svg;
 connectedCallback(){
  if(this.#fields)return;
  this.#root.innerHTML=`<style>${css}</style><section class="panel" aria-label="Service legend">
    <header><strong>Service legend</strong><span>SCHEMATIC LAYERS</span></header>
    <div class="body"><figure class="figure"><img src="${enamel}" alt="">
    <svg viewBox="0 0 162 120" aria-hidden="true"></svg><figcaption>Schematic, not to scale.</figcaption></figure>
    <div><fieldset><legend>Map layers</legend><div></div></fieldset><p class="status" role="status"></p></div></div></section>`;
  this.#fields=this.#root.querySelector('fieldset div');this.#status=this.#root.querySelector('.status');this.#svg=this.#root.querySelector('svg');
  this.#fields.addEventListener('change',e=>{
    e.stopPropagation();const x=e.target;if(this.#disabled||!this.#available.has(x.value))return;
    if(x.checked)this.#visible.add(x.value);else this.#visible.delete(x.value);
    this.#paint();this.dispatchEvent(new Event('change',{bubbles:true,composed:true}));
  });
  this.#render();
 }
 set legend(payload){
  const allowed=new Set(Array.isArray(payload?.available)?payload.available:layers.map(r=>r[0]));
  this.#available=new Set(layers.map(r=>r[0]).filter(id=>allowed.has(id)));
  const visible=new Set(Array.isArray(payload?.visible)?payload.visible:this.#available);
  this.#initial=new Set([...this.#available].filter(id=>visible.has(id)));
  this.formResetCallback();
 }
 get value(){return layers.map(r=>r[0]).filter(id=>this.#visible.has(id));}
 formResetCallback(){this.#visible=new Set(this.#initial);this.#sync();if(this.#fields)this.#render();}
 formDisabledCallback(disabled){this.#disabled=disabled;this.#sync();if(this.#fields)for(const a of this.#fields.querySelectorAll('input'))a.disabled=disabled||!this.#available.has(a.value);}
 #sync(){this.#internals.setFormValue(this.#disabled?null:JSON.stringify(this.value));}
 #render(){
  this.#fields.replaceChildren(...layers.map(([id,name,symbol])=>{
    const label=document.createElement('label'),input=document.createElement('input'),info=document.createElement('span'),title=document.createElement('strong'),desc=document.createElement('small');
    input.type='checkbox';input.value=id;input.checked=this.#visible.has(id);input.disabled=this.#disabled||!this.#available.has(id);
    title.textContent=name;desc.textContent=symbol+(this.#available.has(id)?'':' · unavailable');
    info.append(title,desc);label.append(input,info);return label;
  }));this.#paint();
 }
 #paint(){
  this.#sync();const ns='http://www.w3.org/2000/svg';
  const node=(type,attrs)=>{const n=document.createElementNS(ns,type);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
  for(const [id,,,d] of layers){
    const exists=this.#svg.querySelector('[data-layer="'+id+'"]');
    if(!this.#visible.has(id)){exists?.remove();continue;}
    if(exists)continue;
    const g=node('g',{'data-layer':id,class:'visible'});
    if(id!=='transfer')g.append(node('path',{d,class:id}));
    else for(const [cx,cy] of [[53,89],[78,57],[113,46]])g.append(node('circle',{cx,cy,r:5,class:id}));
    const next=[...this.#svg.children].find(n=>layers.findIndex(r=>r[0]===n.dataset.layer)>layers.findIndex(r=>r[0]===id));
    this.#svg.insertBefore(g,next||null);
  }
  this.#status.textContent=this.value.length?'Showing '+layers.filter(r=>this.#visible.has(r[0])).map(r=>r[1].toLowerCase()).join(', ')+'.':'No map layers shown.';
 }
}
if(!customElements.get('atlas-service-legend'))customElements.define('atlas-service-legend',AtlasServiceLegend);
