const asset=name=>new URL(name,import.meta.url).href;
const names={'depart-at':'Depart at','arrive-by':'Arrive by'};
const pattern=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const day=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',weekday:'short',day:'numeric',month:'short',year:'numeric'});
export class AtlasTripTimeSelector extends HTMLElement{
 static formAssociated=true;
 static observedAttributes=['earliest','latest','required','default-time','default-mode'];
 #internals;#mode='depart-at';#disabled=false;#touched=false;#lastValue=null;
 constructor(){
  super();this.#internals=this.attachInternals();
  const r=this.attachShadow({mode:'open'});
  r.innerHTML=`
<style>
:host{display:block;container-type:inline-size;font:500 .91rem/1.4 system-ui;color:#182f59;--edge:#aebfdb;--blue:#204da9;--ink:#132d5d;--mono:ui-monospace,monospace}
*{box-sizing:border-box}h2,p{margin:0}
section{background:#f8fbff;border:1px solid #8ba6cf;border-bottom:.25rem solid #2852a1}
header{padding:.85rem 1.18rem .78rem;background:#fcfdff;border-top:.27rem solid #2852a1;border-bottom:1px solid var(--edge)}
.code{font:730 .69rem/1.3 var(--mono);text-transform:uppercase;letter-spacing:.1em;color:#425982}
h2{font:785 clamp(1.59rem,6.7cqi,2.64rem)/1 system-ui;letter-spacing:-.065em;margin:.28rem 0}
.body{display:grid;grid-template-columns:minmax(0,1fr) minmax(12.3rem,.95fr);gap:.85rem;align-items:start;padding:.8rem 1.18rem}
fieldset{padding:0;margin:0;border:0;min-width:0}
legend,.label{color:#3a527f;font:710 .7rem/1.3 var(--mono);text-transform:uppercase;margin-bottom:.22rem}
.choices{display:flex;gap:.35rem;flex-wrap:wrap;margin-bottom:.55rem}
.choices label{display:inline-flex;align-items:center;gap:.28rem;min-height:2.75rem;padding:.27rem .38rem;border:1px solid var(--edge);border-radius:.14rem;background:#fff;font-weight:675;font-size:.8rem;cursor:pointer}
.choices label:has(:checked){background:#e9f2ff;border-color:var(--blue)}
.choices input{accent-color:var(--blue);margin:0}
.when{display:grid}
input[type=datetime-local]{width:100%;min-width:0;min-height:2.75rem;padding:.3rem .4rem;border:1px solid #9eb3d2;border-radius:.14rem;background:white;color:var(--ink);font:680 .82rem var(--mono)}
:focus-visible{outline:2px solid #204fae;outline-offset:2px}
.ticket{min-width:0;padding:.8rem .78rem .65rem;border:1px solid #adbcce;border-bottom:1px dashed #7d96ba;background:linear-gradient(90deg,#fcfaf2eb,#fcfaf255),var(--blank) right center/cover,#fcfaf2}
.intent{font:740 .68rem/1.2 var(--mono);text-transform:uppercase;letter-spacing:.08em;color:#31537c}
.time{font:790 clamp(1.75rem,7cqi,2.6rem)/1 var(--mono);letter-spacing:-.07em;margin:.3rem 0}
.day{font-size:.89rem;color:#3b5278;font-weight:690}
footer{padding:.48rem 1.18rem .6rem;border-top:1px solid var(--edge);color:#385479;font-size:.77rem}
@container(max-width:31rem){.body{grid-template-columns:minmax(0,1fr);gap:.55rem}header,.body,footer{padding-inline:.68rem}}
</style>
<section aria-labelledby="heading"><header><p class="code">Signal Atlas · Reservation slip</p><h2 id="heading">Trip Time Selector</h2></header>
<div class="body"><fieldset><legend>Journey timing</legend><div class="choices">
 <label><input type="radio" name="mode" value="depart-at" checked>Depart at</label>
 <label><input type="radio" name="mode" value="arrive-by">Arrive by</label>
</div><label class="when"><span class="label">Local date and time</span><input class="datetime" type="datetime-local" step="60"></label></fieldset>
<div class="ticket" aria-hidden="true"><p class="intent"></p><p class="time"></p><p class="day"></p></div></div>
<footer role="status"></footer></section>`;
  r.querySelector('.ticket').style.setProperty('--blank',`url("${asset('./time-slip.webp')}")`);
  r.querySelector('fieldset').addEventListener('change',event=>{
   if(this.#disabled)return;
   if(event.target.type==='radio'&&Object.hasOwn(names,event.target.value))this.#mode=event.target.value;
   this.#touched=true;this.#sync(true);
  });
  r.querySelector('.datetime').addEventListener('input',()=>this.#sync());
 }
 connectedCallback(){if(!this.#touched)this.#reset();else this.#sync();}
 attributeChangedCallback(name){
  if(name.startsWith('default-')&&!this.#touched)this.#reset();
  else {this.#sync();this.#lastValue=this.value;}
 }
 get value(){
  const input=this.shadowRoot.querySelector('.datetime');
  const n=input.value;
  return pattern.test(n)&&input.validity.valid&&(!input.min||n>=input.min)&&(!input.max||n<=input.max)?{mode:this.#mode,time:n}:null;
 }
 set value(value){
  this.#touched=true;this.#set(value?.mode,value?.time);
 }
 formResetCallback(){this.#touched=false;this.#reset();}
 formDisabledCallback(disabled){this.#disabled=disabled;this.#sync();}
 formStateRestoreCallback(state){if(typeof state==='string')try{this.value=JSON.parse(state);}catch{}}
 #reset(){this.#set(this.getAttribute('default-mode'),this.getAttribute('default-time'));}
 #set(mode,time){
  this.#mode=Object.hasOwn(names,mode)?mode:'depart-at';
  this.shadowRoot.querySelector('.datetime').value=typeof time==='string'&&pattern.test(time)?time:'';
  this.#sync();this.#lastValue=this.value;
 }
 #sync(notify=false){
  const r=this.shadowRoot,input=r.querySelector('.datetime');
  input.min=pattern.test(this.getAttribute('earliest')??'')?this.getAttribute('earliest'):'';
  input.max=pattern.test(this.getAttribute('latest')??'')?this.getAttribute('latest'):'';
  input.required=this.hasAttribute('required');input.disabled=this.#disabled;
  for(const radio of r.querySelectorAll('input[type=radio]')){radio.checked=radio.value===this.#mode;radio.disabled=this.#disabled;}
  const selected=this.value;
  const text=selected?JSON.stringify(selected):null;
  this.#internals.setFormValue(this.#disabled?null:text);
  const flags={};
  for(const key of ['valueMissing','rangeUnderflow','rangeOverflow','stepMismatch','badInput'])if(input.validity[key])flags[key]=true;
  if(!this.#disabled&&Object.keys(flags).length)this.#internals.setValidity(flags,input.validationMessage,input);
  else this.#internals.setValidity({});
  const stamp=selected?new Date(selected.time+':00Z'):null;
  r.querySelector('.intent').textContent=names[this.#mode];
  r.querySelector('.time').textContent=stamp?clock.format(stamp):'--:--';
  r.querySelector('.day').textContent=stamp?day.format(stamp):'Enter a local date and time';
  r.querySelector('footer').textContent=stamp?`${names[this.#mode]} ${clock.format(stamp)} · ${day.format(stamp)} · Local time`
   :!input.validity.valid&&input.value?'Choose a time within the supplied range.':'Times are local to the journey. No timezone conversion.';
  if(notify && JSON.stringify(this.#lastValue)!==JSON.stringify(selected)){
   this.dispatchEvent(new CustomEvent('triptimechange',{detail:{value:selected,previous:this.#lastValue},bubbles:true,composed:true}));
  }
  if(notify||!this.#touched&&input.value===this.getAttribute('default-time'))this.#lastValue=selected;
 }
}
if(!customElements.get('atlas-trip-time-selector'))customElements.define('atlas-trip-time-selector',AtlasTripTimeSelector);
