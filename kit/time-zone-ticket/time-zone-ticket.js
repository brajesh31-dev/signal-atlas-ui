const asset=name=>new URL(name,import.meta.url).href;
const formatCache=new Map();
function makeFormat(zone){
 return new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'shortOffset'});
}
function utc(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value))return null;
 const stamp=new Date(value);
 return Number.isFinite(stamp.getTime())&&stamp.toISOString().replace('.000Z','Z')===value?stamp:null;
}
function local(stamp,zone){
 if(!formatCache.has(zone)){
  if(formatCache.size>=80)formatCache.clear();
  formatCache.set(zone,makeFormat(zone));
 }
 const parts=Object.fromEntries(formatCache.get(zone).formatToParts(stamp).map(({type,value})=>[type,value]));
 return {date:`${parts.year}-${parts.month}-${parts.day}`,clock:`${parts.hour}:${parts.minute}`,offset:parts.timeZoneName};
}
export class AtlasTimeZoneTicket extends HTMLElement{
 #stations=[];#arrivals=[];#last=null;
 constructor(){
  super();const r=this.attachShadow({mode:'open'});
  r.innerHTML=`
<style>
:host{display:block;color:#142b59;container-type:inline-size;font:500 .9rem/1.4 system-ui;--edge:#aebed7;--blue:#244eaf;--mono:ui-monospace,monospace}
*{box-sizing:border-box}h2,p{margin:0}[hidden]{display:none!important}
section{background:#fafcff;border:1px solid #92a9ce;border-top:.27rem solid #2750aa}
header{padding:.86rem 1.16rem .74rem;border-bottom:1px solid var(--edge)}
.code{font:740 .68rem/1.2 var(--mono);letter-spacing:.12em;text-transform:uppercase;color:#3c5583}
h2{font:780 clamp(1.65rem,6.7cqi,2.64rem)/1.05 system-ui;letter-spacing:-.065em;margin:.23rem 0}
.body{padding:.76rem 1.14rem .9rem}
label{display:grid;gap:.21rem;color:#314c7d;font:700 .76rem system-ui}
select{width:100%;min-width:0;min-height:2.68rem;padding:.23rem .33rem;background:#fff;color:#173567;border:1px solid #9db3d5;border-radius:.14rem;font:670 .84rem system-ui}
select:focus-visible{outline:2px solid #1c4baf;outline-offset:2px}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));margin-top:.55rem;border:1px solid #9db0ce;background:linear-gradient(90deg,#fcfaf3d9,#fcfaf340),var(--stub) right center/cover,#fbf8ea}
.stub{padding:.62rem .69rem .73rem;min-width:0}
.stub+.stub{border-left:1px dashed #7894c2;background:#eaf2ffd0}
.label{font:730 .68rem/1.25 var(--mono);color:#314f83;text-transform:uppercase;letter-spacing:.06em}
.clock{font:790 clamp(1.6rem,7cqi,2.9rem)/1.12 var(--mono);letter-spacing:-.07em;margin:.28rem 0 .12rem}
.date,.gmt{font-size:.77rem;color:#3c567b;overflow-wrap:anywhere}
footer{padding:.5rem 1.14rem .6rem;border-top:1px solid var(--edge);background:#edf4ff;color:#264474;font-size:.79rem}
@container(max-width:24rem){header,.body,footer{padding-inline:.66rem}.stub{padding-inline:.45rem}}
</style>
<section aria-labelledby="heading"><header><p class="code">Signal Atlas · Clock transfer</p><h2 id="heading">Time Zone Ticket</h2></header>
<div class="body"><label>Arrival<select class="arrivals"></select></label>
<div class="pair">
 <div class="stub"><label><span class="label">Reference station</span><select class="reference"></select></label><p class="clock first-clock"></p><p class="date first-date"></p><p class="gmt first-gmt"></p></div>
 <div class="stub"><label><span class="label">Compare at station</span><select class="comparison"></select></label><p class="clock second-clock"></p><p class="date second-date"></p><p class="gmt second-gmt"></p></div>
</div></div><footer role="status"></footer></section>`;
  r.querySelector('.pair').style.setProperty('--stub',`url("${asset('./zone-counterfoil.webp')}")`);
  r.querySelector('.body').addEventListener('change',()=>this.#paint(true));
 }
 connectedCallback(){this.#paint();}
 set arrivals(records){
  const seen=new Set();
  this.#arrivals=(Array.isArray(records)?records:[]).slice(0,96).flatMap(x=>{
   const stamp=utc(x?.utc);
   if(!stamp||typeof x?.id!=='string'||!x.id.trim()||seen.has(x.id)||typeof x.title!=='string'||!x.title.trim())return [];
   seen.add(x.id);return [{id:x.id,title:x.title.trim(),stamp}];
  });
  const select=this.shadowRoot.querySelector('.arrivals');
  select.replaceChildren(...this.#arrivals.map(x=>new Option(x.title,x.id)));
  select.disabled=!this.#arrivals.length;this.#paint();
 }
 set stations(records){
  const seen=new Set();
  this.#stations=(Array.isArray(records)?records:[]).slice(0,96).flatMap(x=>{
   if(typeof x?.label!=='string'||!x.label.trim()||typeof x.zone!=='string'||seen.has(x.zone))return [];
   try{makeFormat(x.zone);}catch{return [];}
   seen.add(x.zone);return [{label:x.label.trim(),zone:x.zone}];
  });
  for(const [i,name] of ['.reference','.comparison'].entries()){
   const select=this.shadowRoot.querySelector(name);
   select.replaceChildren(...this.#stations.map(x=>new Option(x.label,x.zone)));
   select.disabled=!this.#stations.length;
   if(i&&this.#stations.length>1)select.selectedIndex=1;
  }
  this.#paint();
 }
 get value(){
  const r=this.shadowRoot,a=this.#arrivals.find(x=>x.id===r.querySelector('.arrivals').value),from=r.querySelector('.reference').value,to=r.querySelector('.comparison').value;
  if(!a||!from||!to)return null;
  return {id:a.id,referenceZone:from,comparisonZone:to,reference:local(a.stamp,from),comparison:local(a.stamp,to)};
 }
 #paint(notify=false){
  const r=this.shadowRoot,v=this.value,cards=[v?.reference,v?.comparison];
  for(const [i,prefix] of ['first','second'].entries()){
   for(const [suffix,value] of [['clock',cards[i]?.clock??'--:--'],['date',cards[i]?.date??'No date'],['gmt',cards[i]?.offset??'']])r.querySelector('.'+prefix+'-'+suffix).textContent=value;
  }
  r.querySelector('footer').textContent=v
   ?v.reference.date===v.comparison.date?'Same calendar day at both stations.':v.comparison.date>v.reference.date?'The comparison station is on a later calendar day.':'The comparison station is on an earlier calendar day.'
   :'Provide valid arrivals and station time zones to compare.';
  if(notify&&JSON.stringify(v)!==JSON.stringify(this.#last))this.dispatchEvent(new CustomEvent('timezonechange',{bubbles:true,composed:true,detail:{value:v,previous:this.#last}}));
  this.#last=v;
 }
}
if(!customElements.get('atlas-time-zone-ticket'))customElements.define('atlas-time-zone-ticket',AtlasTimeZoneTicket);
