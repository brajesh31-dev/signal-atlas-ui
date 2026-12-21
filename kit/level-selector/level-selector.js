const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const point=n=>Number.isFinite(n)?Math.min(94,Math.max(6,n)):null;
export class AtlasLevelSelector extends HTMLElement{
 #levels=[];#active='';#stepFree=false;
 constructor(){
  super();const r=this.attachShadow({mode:'open'});
  r.innerHTML=`
<style>
:host{display:block;container-type:inline-size;font:500 .9rem/1.45 system-ui;color:#152d5b;--edge:#a6badd;--blue:#244ba9;--mono:ui-monospace,monospace}
*{box-sizing:border-box}h2,p,ul{margin:0}
section{background:#f9fcff;border:1px solid #8da8cf;border-top:.25rem solid #2852a8}
header{padding:.82rem 1.1rem .64rem;border-bottom:1px solid var(--edge)}
.code{font:735 .68rem/1.2 var(--mono);text-transform:uppercase;letter-spacing:.09em;color:#395781}
h2{font:790 clamp(1.65rem,6.7cqi,2.7rem)/1 system-ui;letter-spacing:-.063em;margin:.29rem 0 .18rem}
.inside{display:grid;grid-template-columns:minmax(8rem,.78fr) minmax(11rem,1.22fr);gap:.72rem;padding:.71rem 1.09rem}
fieldset{border:0;padding:0;margin:0;min-width:0}legend{padding:0 0 .27rem;font:730 .75rem var(--mono);color:#35527c}
.levels{display:grid;gap:.3rem}
.choice{display:grid;grid-template-columns:auto minmax(0,1fr);gap:.35rem;align-items:center;min-height:2.75rem;padding:.3rem .38rem;background:#fff;border:1px solid #a9bbda;border-radius:.12rem;cursor:pointer}
.choice:has(:checked){border-color:#1f4aad;background:#e7f0ff}
.choice:has(:focus-visible){outline:2px solid #214caf;outline-offset:-2px}
input{accent-color:var(--blue);margin:0}
.floor-name{font-size:.84rem;font-weight:710;overflow-wrap:anywhere}
.step{display:flex;align-items:center;gap:.32rem;min-height:2.75rem;margin-top:.35rem;font-size:.79rem;color:#304d7a}
.plan{position:relative;aspect-ratio:1.43;background:var(--print) center/cover,#edf4ff;border:1px solid #9db4d9;overflow:hidden}
.marker{position:absolute;left:var(--x);top:var(--y);transform:translate(-50%,-50%);display:grid;place-items:center;width:1.19rem;height:1.19rem;border:1px solid #23489d;border-radius:50%;background:#fff;color:#20498f;font:750 .58rem var(--mono)}
.marker[data-free]{background:#ffd571;border-color:#23489d;color:#143367}
.list{padding:0;margin-top:.39rem;list-style:none;border-top:1px solid var(--edge);max-height:9rem;overflow:auto}
.list li{display:flex;justify-content:space-between;gap:.4rem;padding:.24rem .14rem;overflow-wrap:anywhere;border-bottom:1px solid #d4dff1;font-size:.77rem}
.access{color:#465f83;font:680 .67rem/1.12 var(--mono);text-align:right}
footer{padding:.49rem 1.1rem .61rem;background:#eff5ff;border-top:1px solid var(--edge);color:#234577;font-size:.78rem}
@container(max-width:27rem){.inside{grid-template-columns:minmax(0,1fr);gap:.5rem}header,.inside,footer{padding-inline:.66rem}}
</style>
<section aria-labelledby="heading"><header><p class="code">Signal Atlas · Station levels</p><h2 id="heading">Level Selector</h2></header>
<div class="inside"><div><fieldset><legend>Station level</legend><div class="levels"></div></fieldset>
<label class="step"><input type="checkbox" class="filter">Show only confirmed step-free features</label></div>
<div><div class="plan" aria-hidden="true"></div><ul class="list" aria-label="Features on this level"></ul></div></div>
<footer role="status"></footer></section>`;
  r.querySelector('.plan').style.setProperty('--print',`url("${new URL('./level-plan.webp', import.meta.url).href}")`);
  r.querySelector('.levels').addEventListener('change',ev=>{
   if(ev.target.type!=='radio'||ev.target.value===this.#active)return;
   const previous=this.#active;this.#active=ev.target.value;this.#paint();
   this.dispatchEvent(new CustomEvent('levelchange',{bubbles:true,composed:true,detail:{id:this.value,previous:previous||null}}));
  });
  r.querySelector('.filter').addEventListener('change',ev=>{this.#stepFree=ev.target.checked;this.#paint();});
 }
 connectedCallback(){this.#render();}
 get value(){return this.#active||null;}
 set value(id){if(this.#levels.some(level=>level.id===id))this.#active=id;this.#paint();}
 set levels(input){
  const seen=new Set();
  this.#levels=(Array.isArray(input)?input:[]).slice(0,16).flatMap(f=>{
   if(typeof f?.id!=='string'||!f.id.trim()||seen.has(f.id)||typeof f.name!=='string'||!f.name.trim())return [];
   seen.add(f.id);
   const features=(Array.isArray(f.features)?f.features:[]).slice(0,24).flatMap((m,i)=>{
    if(typeof m?.name!=='string'||!m.name.trim())return [];
    return [{name:m.name.trim(),index:i+1,x:point(m.x),y:point(m.y),stepFree:m.stepFree===true?'yes':m.stepFree===false?'no':'unknown'}];
   });
   return [{id:f.id,name:f.name.trim(),features}];
  });
  if(!this.#levels.some(level=>level.id===this.#active))this.#active=this.#levels[0]?.id??'';
  this.#render();
 }
 #render(){
  const place=this.shadowRoot.querySelector('.levels');place.replaceChildren();
  for(const level of this.#levels){
   const label=make('label','choice'),radio=make('input');
   radio.type='radio';radio.name='level';radio.value=level.id;label.append(radio,make('span','floor-name',level.name));place.append(label);
  }
  this.#paint();
 }
 #paint(){
  const r=this.shadowRoot,level=this.#levels.find(x=>x.id===this.#active);
  for(const input of r.querySelectorAll('input[type=radio]'))input.checked=input.value===this.#active;
  r.querySelector('.filter').disabled=!level;
  const shown=level?.features.filter(f=>!this.#stepFree||f.stepFree==='yes')??[];
  const list=r.querySelector('.list'),plan=r.querySelector('.plan');list.replaceChildren();plan.replaceChildren();
  for(const f of shown){
   const row=make('li'),numbered=f.x!==null&&f.y!==null;
   row.append(make('span','',numbered?`${f.index}. ${f.name}`:f.name),
              make('span','access',f.stepFree==='yes'?'Step-free':f.stepFree==='no'?'Not step-free':'Access unknown'));
   list.append(row);
   if(!numbered)continue;
   const marker=make('span','marker',String(f.index));marker.style.setProperty('--x',f.x+'%');marker.style.setProperty('--y',f.y+'%');marker.toggleAttribute('data-free',f.stepFree==='yes');plan.append(marker);
  }
  if(!shown.length)list.append(make('li','',this.#stepFree?'No confirmed step-free features shown.':'No features supplied.'));
  r.querySelector('footer').textContent=level?`${level.name} · ${shown.length} of ${level.features.length} features shown. Schematic only.`:'No station levels supplied.';
 }
}
if(!customElements.get('atlas-level-selector'))customElements.define('atlas-level-selector',AtlasLevelSelector);
