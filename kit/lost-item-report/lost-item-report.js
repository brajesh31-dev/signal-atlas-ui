const plate=new URL('./intake-drawer.webp', import.meta.url).href;
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const css=`
:host{display:block;color:#182f53;font:500 .94rem/1.45 system-ui}
*{box-sizing:border-box}input,textarea,button,select{font:inherit;color:inherit}
.desk{border:1px solid #98add1;background:#f8fbff;border-radius:.65rem;overflow:hidden}
.header{background:#1d407e;color:#fff;padding:.75rem 1rem;display:flex;gap:.65rem;align-items:center;justify-content:space-between}
.header strong{font-size:1.05rem}.header span{font:700 .67rem ui-monospace,monospace;text-align:right}
.art{aspect-ratio:3.35;position:relative;overflow:hidden;background:#dce7f5;border-bottom:1px solid #9cb3d7}
.art img{width:100%;height:100%;object-fit:cover;object-position:50% 57%}
.tag{position:absolute;inset:auto 1rem .55rem auto;background:#ffdf69;color:#202d44;max-width:calc(100% - 2rem);padding:.32rem .48rem .32rem 1.25rem;border:1px solid #876911;border-radius:.16rem;box-shadow:0 2px 5px #26315466;font:750 .73rem/1.35 ui-monospace,monospace;overflow-wrap:anywhere}
.tag:before{content:'';position:absolute;left:.45rem;top:.56rem;width:.4rem;height:.4rem;border-radius:50%;background:#6a531d}
.body{padding:.85rem 1rem 1rem}h3,p{margin:0 0 .58rem}h3{font-size:1.05rem}
.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.65rem}label{display:grid;gap:.22rem;min-width:0;font-weight:710;font-size:.82rem}.wide{grid-column:1/-1}
input,select,textarea{min-width:0;max-width:100%;width:100%;background:#fff;padding:.52rem;border:1px solid #8098bc;border-radius:.32rem;min-height:2.75rem}
textarea{resize:vertical}.hint,.status{font-size:.81rem;color:#3a5379}.hint{margin:.2rem 0 .65rem}
.actions{display:flex;flex-wrap:wrap;gap:.48rem;margin-top:.7rem}
button{min-height:2.75rem;border-radius:.28rem;padding:.43rem .6rem;border:1px solid #5472a6;background:#e9f0fc;font-weight:730;cursor:pointer}
.primary{background:#244c92;border-color:#193d7b;color:white}
:where(button,input,textarea,select,[tabindex]):focus-visible{outline:2px solid #1e54a5;outline-offset:2px}
dl{display:grid;grid-template-columns:7rem minmax(0,1fr);gap:.35rem .65rem;margin:.5rem 0;padding:.62rem;background:#fffbed;border:1px solid #c9be9e;overflow-wrap:anywhere}
dt{font-weight:700}dd{margin:0;white-space:pre-wrap}
.status{margin:.6rem 0 0;min-height:1.35em}
[hidden]{display:none!important}
@keyframes advance{0%{transform:translateX(1rem) rotate(4deg);opacity:.62}100%{transform:none;opacity:1}}
@media(prefers-reduced-motion:no-preference){.reviewing .tag{animation:advance .28s cubic-bezier(.2,.75,.25,1) both}}
@media(max-width:420px){.fields{grid-template-columns:minmax(0,1fr)}.art{aspect-ratio:2.75}dl{grid-template-columns:6.25rem minmax(0,1fr)}}
`;
class AtlasLostItemReport extends HTMLElement {
  #root=this.attachShadow({mode:'open'});#points=new Map();#categories=new Map();#form;#sheet;#review;#head;#tag;#status;#object;#station;#date;#description;#snapshot=null;
  connectedCallback(){
    if(this.#form)return;
    this.#root.innerHTML=`<style>${css}</style><div class="desk">
      <div class="header"><strong>Lost item report</strong><span>REPORT DRAFT</span></div>
      <div class="art"><img src="${plate}" alt=""><span class="tag" aria-hidden="true">ITEM NOT ENTERED</span></div>
      <div class="body">
        <form><p class="hint" id="item-hint">Describe the item, not yourself. Don’t enter contact details or payment information.</p>
          <div class="fields">
            <label>Item type<select name="category" required></select></label>
            <label>Last seen at<select name="station" required></select></label>
            <label>Last seen date<input name="date" type="date" required></label>
            <label>Vehicle or route (optional)<input name="vehicle" maxlength="60"></label>
            <label class="wide">Brief description<textarea name="description" rows="3" required maxlength="240" aria-describedby="item-hint"></textarea></label>
          </div>
          <div class="actions"><button class="primary" type="submit">Review report</button><button type="reset">Clear draft</button></div>
        </form>
        <section class="review" hidden><h3 tabindex="-1">Review your draft</h3><dl></dl>
          <div class="actions"><button class="primary handoff" type="button">Use this draft</button><button class="back" type="button">Back to edit</button></div>
        </section>
        <p class="status" role="status"></p>
      </div></div>`;
    const pick=s=>this.#root.querySelector(s);
    this.#sheet=pick('.desk');this.#form=pick('form');this.#review=pick('.review');this.#head=pick('.review h3');
    this.#tag=pick('.tag');this.#status=pick('.status');this.#object=pick('[name=category]');
    this.#station=pick('[name=station]');this.#date=pick('[name=date]');this.#description=pick('textarea');
    this.#form.addEventListener('input',()=>{this.#description.setCustomValidity('');this.#status.textContent='';this.#updateTag();});
    this.#form.addEventListener('reset',()=>queueMicrotask(()=>{
      this.#description.setCustomValidity('');this.#updateTag();this.#status.textContent='Draft cleared.';
    }));
    this.#form.addEventListener('submit',e=>{
      e.preventDefault();
      const description=this.#description.value.trim();
      const category=this.#object.value,station=this.#station.value,date=this.#date.value;
      this.#description.setCustomValidity(description?'':'Enter a short description of the item.');
      if(!this.#categories.has(category)||!this.#points.has(station)||!this.#form.reportValidity())return;
      this.#snapshot={category,station,date,vehicle:this.#form.elements.vehicle.value.trim(),description};this.#present();
    });
    pick('.back').addEventListener('click',()=>this.#edit(true));
    pick('.handoff').addEventListener('click',()=>{
      if(!this.#snapshot)return;
      const draft={...this.#snapshot};this.#edit(true);
      this.#status.textContent='Draft ready. No report sent.';
      this.dispatchEvent(new CustomEvent('atlas-lost-item-draft',{bubbles:true,composed:true,detail:draft}));
    });
    this.#populate();
  }
  set options(data){
    this.#points=this.#choices(data?.stations);
    this.#categories=this.#choices(data?.categories);
    if(this.#form){this.#edit(false);this.#populate();}
  }
  get draft(){
    if(!this.#form)return null;
    return {category:this.#object.value,station:this.#station.value,date:this.#date.value,
      vehicle:this.#form.elements.vehicle.value.trim(),description:this.#description.value.trim()};
  }
  #choices(items){
    const m=new Map();
    for(const row of Array.isArray(items)?items:[]){
      if(typeof row?.id==='string'&&slug.test(row.id)&&typeof row.label==='string'&&row.label.trim()&&!m.has(row.id))
        m.set(row.id,row.label.trim());
    }
    return m;
  }
  #populate(){
    for(const [select,map] of [[this.#object,this.#categories],[this.#station,this.#points]]){
      const prior=select.value;
      select.replaceChildren(new Option('Choose one',''),...[...map].map(([id,label])=>new Option(label,id)));
      select.value=map.has(prior)?prior:'';
    }
    this.#updateTag();
  }
  #updateTag(){
    const item=this.#categories.get(this.#object.value);
    const station=this.#points.get(this.#station.value);
    this.#tag.textContent=(item??'Item not entered')+(station?' / '+station:'');
  }
  #edit(focus){
    this.#snapshot=null;this.#form.hidden=false;this.#review.hidden=true;this.#sheet.classList.remove('reviewing');
    this.#updateTag();this.#status.textContent='';
    if(focus)this.#form.querySelector('[type=submit]').focus();
  }
  #present(){
    const r=this.#snapshot;
    const dl=this.#review.querySelector('dl');dl.replaceChildren();
    for(const [name,value] of [['Item',this.#categories.get(r.category)],['Last seen',this.#points.get(r.station)],['Date',r.date],...(r.vehicle?[['Vehicle',r.vehicle]]:[]),['Description',r.description]]){
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=name;dd.textContent=value;dl.append(dt,dd);
    }
    this.#status.textContent='';this.#form.hidden=true;this.#review.hidden=false;
    this.#tag.textContent='READY TO REVIEW';this.#sheet.classList.add('reviewing');this.#head.focus();
  }
}
if(!customElements.get('atlas-lost-item-report'))customElements.define('atlas-lost-item-report',AtlasLostItemReport);
