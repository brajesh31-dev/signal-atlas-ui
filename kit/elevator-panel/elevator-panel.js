const stateNames={available:'Reported available',maintenance:'Maintenance',offline:'Out of service',unknown:'Status unknown'};
const word=x=>typeof x==='string'?x.trim():'';
const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
export class AtlasElevatorPanel extends HTMLElement{
 #floors=[];#cars=[];#from='';#to='';#updated='';
 constructor(){
  super();const r=this.attachShadow({mode:'open'});
  r.innerHTML=`
<style>
:host{display:block;container-type:inline-size;color:#172f5c;font:500 .9rem/1.4 system-ui;--line:#a8bddd;--blue:#254da6;--mono:ui-monospace,monospace}
*{box-sizing:border-box}h2,p,ul{margin:0}
section{border:1px solid #90a9cf;border-top:.27rem solid #254da6;background:#fafcff}
header{min-height:5.66rem;padding:.9rem 1.14rem .72rem;background:linear-gradient(90deg,#fcfdff 0%,#fcfdffe8 45%,#fcfdff1f 94%),var(--door) center right/cover,#f9fcff;border-bottom:1px solid var(--line)}
.code{font:740 .69rem/1.25 var(--mono);letter-spacing:.1em;text-transform:uppercase;color:#3b5581}
h2{font:795 clamp(1.78rem,6.7cqi,2.62rem)/1 system-ui;letter-spacing:-.06em;margin:.26rem 0}
.interior{padding:.76rem 1.09rem .69rem}
.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem;margin-bottom:.6rem}
label{display:grid;gap:.24rem;min-width:0;color:#355480;font:720 .74rem var(--mono)}
select{min-height:2.75rem;width:100%;min-width:0;padding:.26rem .38rem;border:1px solid #9bb2d7;border-radius:.16rem;color:#183968;background:#fff;font:690 .82rem system-ui}
select:focus-visible{outline:2px solid #2350ae;outline-offset:2px}
.list{list-style:none;padding:0;border-top:1px solid var(--line)}
.car{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:.42rem;align-items:center;min-height:2.56rem;padding:.35rem .28rem;border-bottom:1px solid #cbd8ed}
.lamp{width:.69rem;height:.69rem;border-radius:50%;border:1px solid #647fa9;background:#bdc8da}
.car[data-state=available] .lamp{background:#305bbb;border-color:#234995}
.car[data-state=offline] .lamp{background:#ad5061;border-color:#792c41}
.car[data-state=maintenance] .lamp{background:#f2c35d;border-color:#8a5a09}
.label{font-weight:720;overflow-wrap:anywhere}.state{text-align:right;font:700 .68rem/1.13 var(--mono);text-transform:uppercase;color:#2c4b7c}
.empty{padding:.52rem .28rem;color:#3d5781;font-size:.82rem}
footer{border-top:1px solid var(--line);padding:.51rem 1.13rem .65rem;background:#eef4ff;font-size:.79rem;color:#244474;overflow-wrap:anywhere}
.updated{font-size:.72rem;color:#3f5b85;margin-top:.14rem}
@container(max-width:26rem){header,.interior,footer{padding-inline:.64rem}.state{font-size:.63rem}}
</style>
<section aria-labelledby="panel-title"><header><p class="code">Signal Atlas · Lift status board</p><h2 id="panel-title">Elevator Panel</h2></header>
<div class="interior"><div class="fields"><label>From level<select data-key="from"></select></label><label>To level<select data-key="to"></select></label></div>
<ul class="list" aria-label="Elevators serving the selected floors"></ul></div>
<footer role="status"><p class="summary"></p><p class="updated"></p></footer></section>`;
  r.querySelector('header').style.setProperty('--door',`url("${new URL('./lift-enamel.webp', import.meta.url).href}")`);
  r.querySelector('.fields').addEventListener('change',ev=>{
   const key=ev.target.dataset.key;if(!['from','to'].includes(key))return;
   const previous=this.pair;
   this.#set(key==='from'?ev.target.value:this.#from,key==='to'?ev.target.value:this.#to);
   if(previous.from!==this.#from||previous.to!==this.#to){
    this.dispatchEvent(new CustomEvent('elevatorpairchange',{bubbles:true,composed:true,detail:{...this.pair,previous,matching:this.matching}}));
   }
  });
 }
 connectedCallback(){this.#render();}
 set network(data){
  const floors=new Set(),cars=new Set();
  this.#floors=(Array.isArray(data?.floors)?data.floors:[]).slice(0,30).flatMap(f=>{
   const id=word(f?.id),label=word(f?.label);if(!id||!label||floors.has(id))return [];
   floors.add(id);return [{id,label}];
  });
  this.#cars=(Array.isArray(data?.elevators)?data.elevators:[]).slice(0,40).flatMap(e=>{
   const id=word(e?.id),label=word(e?.label);
   if(!id||!label||cars.has(id))return [];
   cars.add(id);
   return [{id,label,serves:new Set((Array.isArray(e.floors)?e.floors:[]).filter(x=>floors.has(x))),
    status:Object.hasOwn(stateNames,e.status)?e.status:'unknown'}];
  });
  this.#updated=word(data?.publishedLabel);
  this.#render();
  this.#set(data?.defaultFrom??this.#from,data?.defaultTo??this.#to);
 }
 get pair(){return {from:this.#from||null,to:this.#to||null};}
 set pair(value){this.#set(value?.from,value?.to);}
 get matching(){
  return this.#from&&this.#to?this.#cars.filter(c=>c.serves.has(this.#from)&&c.serves.has(this.#to)).map(c=>({id:c.id,status:c.status})):[];
 }
 #render(){
  for(const sel of this.shadowRoot.querySelectorAll('select')){
   sel.replaceChildren(new Option('Select a level',''),...this.#floors.map(f=>new Option(f.label,f.id)));
   sel.disabled=!this.#floors.length;
  }
  this.#paint();
 }
 #set(from,to){
  const seen=id=>this.#floors.some(f=>f.id===id);
  this.#from=seen(from)?from:'';this.#to=seen(to)&&to!==this.#from?to:'';
  this.#paint();
 }
 #paint(){
  const r=this.shadowRoot;
  for(const sel of r.querySelectorAll('select')){
   const from=sel.dataset.key==='from';
   sel.value=from?this.#from:this.#to;
   for(const o of sel.options)o.disabled=Boolean(o.value&&(o.value===(from?this.#to:this.#from)));
  }
  const list=r.querySelector('.list'),pairComplete=Boolean(this.#from&&this.#to),ids=new Set(this.matching.map(x=>x.id));
  const shown=this.#cars.filter(c=>ids.has(c.id));list.replaceChildren();
  for(const car of shown){
   const row=make('li',undefined,'car'),lamp=make('span','', 'lamp');lamp.setAttribute('aria-hidden','true');
   row.dataset.state=car.status;row.append(lamp,make('span',car.label,'label'),make('span',stateNames[car.status],'state'));list.append(row);
  }
  if(!shown.length)list.append(make('li',pairComplete?'No listed elevator serves both levels.':'Choose two different levels.','empty'));
  const available=shown.filter(c=>c.status==='available').length;
  r.querySelector('.summary').textContent=pairComplete?`${shown.length} matching ${shown.length===1?'elevator':'elevators'} · ${available} reported available`:'Elevator operating reports by level pair.';
  r.querySelector('.updated').textContent=this.#updated||'No report timestamp supplied.';
 }
}
if(!customElements.get('atlas-elevator-panel'))customElements.define('atlas-elevator-panel',AtlasElevatorPanel);
