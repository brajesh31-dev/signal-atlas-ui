const clip = new URL('./inspection-clipboard.webp', import.meta.url).href;
const choices=[['unreviewed','Not reviewed'],['observed','Observed'],['follow-up','Follow up']];
const supported=new Set(choices.map(c=>c[0]));
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const str=v=>typeof v==='string'?v.trim():'';
const css=`
:host{display:block;color:#173158;font:500 .91rem/1.43 system-ui}
*{box-sizing:border-box}input,textarea{font:inherit;color:inherit}[hidden]{display:none!important}
.panel{border:1px solid #95accf;border-radius:.57rem;overflow:hidden;background:#f8fbff}
header{display:flex;justify-content:space-between;align-items:center;gap:.62rem;padding:.68rem .85rem;background:#173d7a;color:white}
header span{font:740 .69rem ui-monospace,monospace;text-align:right}
.photo{height:5.7rem;position:relative;background:#e8eff9;overflow:hidden}.photo img{width:100%;height:100%;object-fit:cover;object-position:center 48%}
.body{padding:.7rem .82rem}p{margin:0}.hint{font-size:.78rem;color:#3b567b;margin-bottom:.53rem}
fieldset{min-width:0;margin:0 0 .55rem;padding:.4rem .52rem .48rem;border:1px solid #a2b8d8;border-left:4px solid #889fbe;background:white}
fieldset[data-state=observed]{border-left-color:#2860a1}fieldset[data-state=follow-up]{border-left-color:#c09238;background:#fffaf0}
legend{font-weight:740;padding:0 .22rem;overflow-wrap:anywhere;max-width:100%}
.options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.18rem}
.options label{display:flex;align-items:center;gap:.22rem;min-height:2.7rem;font-size:.72rem;font-weight:690;overflow-wrap:anywhere;cursor:pointer}
.options input{width:.97rem;height:.97rem;flex:none;accent-color:#245b9b}
.note{display:grid;gap:.19rem;font-size:.72rem;font-weight:700;padding-top:.24rem}
textarea{width:100%;min-height:3rem;resize:vertical;border:1px solid #7b96bb;border-radius:.23rem;background:#fff;padding:.3rem .4rem}
:where(input,textarea):focus-visible{outline:2px solid #2258a0;outline-offset:2px}
.status{background:#e8f1fc;border-left:4px solid #6d8eb8;padding:.43rem .54rem;font-size:.8rem}
@keyframes slip{from{transform:translateY(-.24rem);opacity:.72}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:no-preference){.note:not([hidden]){animation:slip .22s ease-out both}}
`;
class AtlasObservationChecklist extends HTMLElement{
 static formAssociated=true;
 #internals=this.attachInternals();#root=this.attachShadow({mode:'open'});#items=[];#values=new Map();#disabled=false;#form;#status;
 connectedCallback(){
  if(this.#form)return;
  this.#root.innerHTML=`<style>${css}</style><section class="panel" aria-label="Observation checklist">
  <header><strong>Observation checklist</strong><span>LOCAL FIELD NOTES</span></header><div class="photo"><img src="${clip}" alt=""></div>
  <div class="body"><p class="hint">Record observations, not clearance or completed maintenance.</p><div class="entries"></div><p class="status" role="status"></p></div></section>`;
  this.#form=this.#root.querySelector('.entries');this.#status=this.#root.querySelector('.status');
  this.#form.addEventListener('change',e=>{
    e.stopPropagation();if(this.#disabled)return;
    const el=e.target,field=el.closest('fieldset');const state=this.#values.get(field?.dataset.id);if(!state)return;
    if(el.type==='radio'&&el.checked&&supported.has(el.value)&&el.value!==state.result){
      state.result=el.value;field.dataset.state=state.result;
      field.querySelector('.note').hidden=state.result!=='follow-up';
      this.#sync();this.#summary();this.dispatchEvent(new Event('change',{bubbles:true,composed:true}));
    }else if(el.tagName==='TEXTAREA'&&state.result==='follow-up'){
      const note=str(el.value).slice(0,180);if(note===state.note)return;
      state.note=note;this.#sync();this.dispatchEvent(new Event('change',{bubbles:true,composed:true}));
    }
  });
  this.#form.addEventListener('input',e=>{
    if(this.#disabled||e.target.tagName!=='TEXTAREA')return;
    const row=this.#values.get(e.target.closest('fieldset')?.dataset.id);
    if(row?.result==='follow-up'){
      const note=str(e.target.value).slice(0,180);
      this.#internals.setFormValue(this.#encode(e.target.closest('fieldset').dataset.id,note));
    }
  });
  this.#render();
 }
 set observations(payload){
  const ids=new Set();this.#items=[];
  for(const x of Array.isArray(payload)?payload:[]){
    const id=str(x?.id),label=str(x?.label);
    if(!slug.test(id)||ids.has(id)||!label||this.#items.length===12)continue;
    ids.add(id);this.#items.push({id,label,result:supported.has(x.result)?x.result:'unreviewed',note:str(x.note).slice(0,180)});
  }
  this.formResetCallback();
 }
 get value(){return this.#rows();}
 formResetCallback(){
  this.#values=new Map(this.#items.map(x=>[x.id,{result:x.result,note:x.note}]));
  this.#sync();if(this.#form)this.#render();
 }
 formDisabledCallback(disabled){
  this.#disabled=disabled;this.#sync();if(this.#form)for(const field of this.#form.querySelectorAll('fieldset'))field.disabled=disabled;
 }
 #rows(override='',draft=''){
  return this.#items.flatMap(x=>{
    const v=this.#values.get(x.id);
    return v&&v.result!=='unreviewed'?[v.result==='follow-up'
     ?{id:x.id,result:v.result,note:x.id===override?draft:v.note}:{id:x.id,result:v.result}]:[];
  });
 }
 #encode(over,draft){const rows=this.#rows(over,draft);return this.#disabled||!rows.length?null:JSON.stringify(rows);}
 #sync(){this.#internals.setFormValue(this.#encode());}
 #summary(){
  const values=this.#rows(),pending=values.filter(r=>r.result==='follow-up').length;
  this.#status.textContent=this.#items.length?values.length+' of '+this.#items.length+' reviewed in draft · '+pending+' marked for follow-up.':'No checklist items supplied.';
 }
 #render(){
  this.#form.replaceChildren(...this.#items.map((x,i)=>{
    const v=this.#values.get(x.id),field=document.createElement('fieldset'),title=document.createElement('legend'),list=document.createElement('div');
    title.textContent=x.label;field.dataset.id=x.id;field.dataset.state=v.result;field.disabled=this.#disabled;list.className='options';
    for(const [value,name] of choices){
      const l=document.createElement('label'),r=document.createElement('input');r.type='radio';r.value=value;r.name='item-'+i;r.checked=value===v.result;l.append(r,name);list.append(l);
    }
    const note=document.createElement('label'),area=document.createElement('textarea');note.className='note';note.hidden=v.result!=='follow-up';area.maxLength=180;area.rows=2;area.value=v.note;
    note.append('Follow-up note for '+x.label,area);field.append(title,list,note);return field;
  }));this.#summary();
 }
}
if(!customElements.get('atlas-observation-checklist'))customElements.define('atlas-observation-checklist',AtlasObservationChecklist);
