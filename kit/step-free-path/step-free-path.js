const create=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
const titleFor={confirmed:'Step-free reported',blocked:'Blocked',unknown:'Not confirmed'};
const string=x=>typeof x==='string'?x.trim():'';
function audit(segments){
 return segments.map((seg,i)=>{
  const disconnected=i>0&&segments[i-1].to!==seg.from;
  if(seg.open===false)return {...seg,state:'blocked',reason:'This link is reported closed.',disconnected};
  if(seg.stepFree===false)return {...seg,state:'blocked',reason:'This link is reported not step-free.',disconnected};
  if(disconnected)return {...seg,state:'unknown',reason:'This link does not join the previous link.',disconnected};
  if(seg.open!==true||seg.stepFree!==true)return {...seg,state:'unknown',reason:'Open and step-free status are not both confirmed.',disconnected};
  return {...seg,state:'confirmed',reason:'Reported open and step-free.',disconnected};
 });
}
export class AtlasStepFreePath extends HTMLElement{
 #plans=[];#active='';
 constructor(){
  super();const r=this.attachShadow({mode:'open'});
  r.innerHTML=`
<style>
:host{display:block;container-type:inline-size;color:#152f59;font:500 .91rem/1.43 system-ui;--line:#a7bcdd;--blue:#2753a7;--mono:ui-monospace,monospace}
*{box-sizing:border-box}h2,p,ol{margin:0}[hidden]{display:none!important}
section{background:#fbfdff;border:1px solid #90a9cf;border-bottom:.25rem solid #2a54a7}
header{padding:.88rem 1.12rem .73rem;border-top:.25rem solid #2a54a7;border-bottom:1px solid var(--line);background:linear-gradient(90deg,#fcfdff 4%,#fcfdffef 37%,#fcfdff36 92%),var(--corridor) right center/cover,#f9fcff}
.code{font:735 .69rem/1.2 var(--mono);letter-spacing:.11em;text-transform:uppercase;color:#3d5a86}
h2{font:790 clamp(1.62rem,6.6cqi,2.65rem)/1 system-ui;letter-spacing:-.065em;margin:.31rem 0}
.body{padding:.67rem 1.12rem .77rem}
label{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:.44rem;color:#35527f;font:710 .78rem system-ui}
select{min-width:0;width:100%;min-height:2.75rem;padding:.25rem .38rem;border-radius:.15rem;border:1px solid #a6bcdb;background:white;color:#193b72;font:700 .83rem system-ui}
select:focus-visible{outline:2px solid #2350a8;outline-offset:2px}
.links{list-style:none;padding:0;margin-top:.55rem}
.link{position:relative;display:grid;grid-template-columns:1.22rem minmax(0,1fr);gap:.37rem;padding:.38rem .45rem;border-top:1px solid #cfdaee}
.link:last-child{border-bottom:1px solid #cfdaee}
.marker{display:grid;place-items:center;align-self:start;justify-self:center;z-index:1;min-width:1.04rem;height:1.04rem;background:#2850a9;color:white;font:750 .59rem var(--mono);border-radius:50%}
.link[data-state=blocked] .marker{border-radius:.08rem;background:#8c2d41}
.link[data-state=unknown] .marker{background:#ddad40;color:#233d64}
.link:not(:last-child)::before{content:"";position:absolute;inset:.83rem auto -.4rem 1.04rem;width:.12rem;background:#9db4d9}
.road{display:flex;justify-content:space-between;gap:.5rem;align-items:baseline}
.title{font-weight:740;overflow-wrap:anywhere}.flag{font:750 .66rem/1.2 var(--mono);text-align:right;letter-spacing:.04em;text-transform:uppercase}
.reason{font-size:.77rem;color:#3b557d;overflow-wrap:anywhere;margin-top:.11rem}
footer{padding:.51rem 1.12rem .67rem;background:#eef4ff;border-top:1px solid var(--line);font-size:.8rem;color:#224274;overflow-wrap:anywhere}
.overall{font-weight:750}.caution{font-size:.74rem;color:#405a82;margin-top:.13rem}
@container(max-width:26rem){header,.body,footer{padding-inline:.66rem}.road{display:grid;gap:.1rem}.flag{text-align:left}}
</style>
<section aria-labelledby="path-title"><header><p class="code">Signal Atlas · Access inspection</p><h2 id="path-title">Step-Free Path</h2></header>
<div class="body"><label>Inspect route <select></select></label><ol class="links" aria-label="Ordered route links"></ol></div>
<footer role="status"><p class="overall"></p><p class="caution">Reported status only. Check station notices before you travel.</p></footer>
</section>`;
  r.querySelector('header').style.setProperty('--corridor',`url("${new URL('./ramp-corridor.webp', import.meta.url).href}")`);
  r.querySelector('select').addEventListener('change',ev=>{
   const previous=this.#active;
   if(previous===ev.target.value)return;
   this.#active=ev.target.value;this.#paint();
   this.dispatchEvent(new CustomEvent('stepfreepathchange',{bubbles:true,composed:true,detail:{id:this.value,previous:previous||null,result:this.result}}));
  });
 }
 connectedCallback(){this.#paint();}
 get value(){return this.#active||null;}
 set value(id){if(this.#plans.some(p=>p.id===id)){this.#active=id;this.#paint();}}
 get result(){
  const selected=this.#plans.find(p=>p.id===this.#active);
  if(!selected||!selected.links.length)return null;
  const statuses=audit(selected.links), blocker=statuses.find(s=>s.state==='blocked'), uncertain=statuses.find(s=>s.state==='unknown');
  return {status:blocker?'blocked':uncertain?'unknown':'confirmed',issue:(blocker??uncertain)?.title??null};
 }
 set paths(records){
  const used=new Set();
  this.#plans=(Array.isArray(records)?records:[]).slice(0,12).flatMap(path=>{
   const id=string(path?.id),name=string(path?.name);
   if(!id||!name||used.has(id))return [];
   used.add(id);
   const links=(Array.isArray(path.links)?path.links:[]).slice(0,48).map((s,i)=>{
    const from=string(s?.from),to=string(s?.to);
    const available=Boolean(from&&to);
    return {from,to,title:string(s?.title)||(available?`${from} → ${to}`:`Link ${i+1}`),open:available?s.open:null,stepFree:available?s.stepFree:null};
   });
   return [{id,name,links}];
  });
  const menu=this.shadowRoot.querySelector('select');
  menu.replaceChildren(...this.#plans.map(p=>new Option(p.name,p.id)));
  if(!this.#plans.some(p=>p.id===this.#active))this.#active=this.#plans[0]?.id??'';
  this.#paint();
 }
 #paint(){
  const r=this.shadowRoot,list=r.querySelector('.links'),menu=r.querySelector('select');
  const plan=this.#plans.find(p=>p.id===this.#active),result=this.result;
  menu.disabled=!plan;menu.value=this.#active;list.replaceChildren();
  for(const [i,seg] of audit(plan?.links??[]).entries()){
   const row=create('li','link'),mark=create('span','marker',String(i+1)),body=create('div'),road=create('div','road');
   row.dataset.state=seg.state;mark.setAttribute('aria-hidden','true');
   road.append(create('span','title',seg.title),create('span','flag',titleFor[seg.state]));
   body.append(road,create('p','reason',seg.reason+(seg.disconnected&&seg.state==='blocked'?' It also does not join the previous link.':'')));
   row.append(mark,body);list.append(row);
  }
  r.querySelector('.overall').textContent=!result?'No route links supplied.':
   result.status==='blocked'?`Step-free route blocked at ${result.issue}.`:
   result.status==='unknown'?`Step-free route not confirmed at ${result.issue}.`:
   'All supplied links are reported open and step-free.';
 }
}
if(!customElements.get('atlas-step-free-path'))customElements.define('atlas-step-free-path',AtlasStepFreePath);
