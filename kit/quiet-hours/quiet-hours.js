const dialArt = new URL('./quiet-clock.webp', import.meta.url).href;
const asMin = value => typeof value==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(value)
 ? +value.slice(0,2)*60 + +value.slice(3) : null;
const clock = mins => `${String(Math.floor(mins/60)).padStart(2,'0')}:${String(mins%60).padStart(2,'0')}`;
const point = (minute,radius) => {
 const a=minute/1440*Math.PI*2-Math.PI/2;
 return [100+Math.cos(a)*radius,100+Math.sin(a)*radius];
};
export class AtlasQuietHours extends HTMLElement {
 static formAssociated=true;
 #form=this.attachInternals();
 #bits;
 #initial={start:'22:00',end:'07:00',at:'23:00'};
 #last='';
 constructor(){
  super();
  const root=this.attachShadow({mode:'open'});
  root.innerHTML=`<style>
  :host{display:block;color:#162b50;font:500 1rem/1.38 system-ui;container-type:inline-size}
  *{box-sizing:border-box}h2,p{margin:0}
  .instrument{padding:clamp(.69rem,3.6cqi,1.2rem);border:1px solid #8ba4c8;border-bottom:4px solid #2b579b;background:#f7fbff}
  .plate{font:750 .65rem/1.35 ui-monospace,monospace;letter-spacing:.13em;text-transform:uppercase;color:#375982}
  h2{font-size:clamp(1.35rem,5cqi,2.18rem);letter-spacing:-.057em;line-height:1.04;margin:.24rem 0 .54rem}
  .body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:1rem;align-items:center}
  .face{position:relative;width:100%;max-width:16rem;margin:auto;aspect-ratio:1}
  .face img,.face svg{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:contain}
  .caption{fill:#173963;font:700 10px ui-monospace,monospace;text-anchor:middle}
  .arc{stroke:#244f94;stroke-width:8;fill:none;stroke-linecap:round}
  .rail{fill:none;stroke:#6c85a4;stroke-width:2}
  .hand{stroke:#a85712;stroke-width:3.5;stroke-linecap:round;transform-origin:100px 100px;transition:transform .12s ease-out}
  label{display:grid;gap:.17rem;min-width:0;font-size:.74rem;color:#37537e;font-weight:760}
  .times{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.45rem}
  input[type=time]{width:100%;min-width:0;min-height:44px;background:#fff;border:1px solid #8aa1c6;color:#152e58;padding:.13rem .23rem;font:inherit}
  .inspect{margin:.55rem 0 .36rem}.inspect .readout{display:inline;font:760 .8rem ui-monospace,monospace}
  input[type=range]{height:44px;margin:0;accent-color:#2554a1;width:100%}
  input:focus-visible{outline:2px solid #2556a1;outline-offset:2px}
  [role=status]{font-size:.82rem;font-weight:770;background:#e6eefc;border-left:4px solid #2b60a6;padding:.43rem .52rem}
  [role=status][data-quiet=true]{background:#fff1c7;border-left-color:#a16915}
  .note{font-size:.69rem;color:#456187;margin-top:.4rem}
  @container(max-width:425px){.body{grid-template-columns:1fr;gap:.5rem}.face{max-width:12rem}}
  @media(prefers-reduced-motion:reduce){.hand{transition:none}}
  </style><div class="instrument"><p class="plate">24-hour reference dial</p><h2>Quiet hours</h2>
  <div class="body"><div class="face"><img alt="" aria-hidden="true"><svg viewBox="0 0 200 200" aria-hidden="true">
    <circle class="rail" cx="100" cy="100" r="63"/><path class="arc"/>
    <text x="100" y="29" class="caption">00</text><text x="177" y="104" class="caption">06</text>
    <text x="100" y="179" class="caption">12</text><text x="23" y="104" class="caption">18</text>
    <line class="hand" x1="100" y1="100" x2="100" y2="49"/><circle cx="100" cy="100" r="5" fill="#193b6c"/>
  </svg></div><div><div class="times">
    <label>Quiet starts<input class="start" type="time" step="60"></label>
    <label>Quiet ends<input class="end" type="time" step="60"></label></div>
    <label class="inspect"><span>Preview local time <span class="readout" aria-hidden="true"></span></span><input class="preview" type="range" min="0" max="1439" step="1"></label>
    <p role="status"></p><p class="note">Local wall-clock example. Does not silence device notifications.</p>
  </div></div></div>`;
  const get=s=>root.querySelector(s);
  this.#bits={start:get('.start'),end:get('.end'),preview:get('.preview'),arc:get('.arc'),hand:get('.hand'),
    status:get('[role=status]'),output:get('.readout')};
  get('img').src=dialArt;
  for(const field of [this.#bits.start,this.#bits.end]){
   field.addEventListener('input',event=>{event.stopPropagation();this.#render();});
   field.addEventListener('change',event=>{
    event.stopPropagation();this.#render();const serialized=JSON.stringify(this.value);
    if(this.#last===serialized)return;this.#last=serialized;
    this.dispatchEvent(new CustomEvent('change',{bubbles:true,composed:true,detail:{value:this.value}}));
   });
  }
  this.#bits.preview.addEventListener('input',event=>{event.stopPropagation();this.#render();});
  this.#bits.preview.addEventListener('change',event=>event.stopPropagation());
  this.formResetCallback();
 }
 set schedule(value){
  this.#initial={start:asMin(value?.start)!==null?value.start:'',end:asMin(value?.end)!==null?value.end:'',
   at:asMin(value?.preview)!==null?value.preview:'12:00'};
  this.formResetCallback();
 }
 get value(){
  const {start,end}=this.#bits,a=asMin(start.value),b=asMin(end.value);
  return a===null||b===null ? null : {start:start.value,end:end.value,overnight:a>b};
 }
 formResetCallback(){
  const {start,end,preview}=this.#bits;
  start.value=this.#initial.start;end.value=this.#initial.end;preview.value=String(asMin(this.#initial.at));
  this.#last=JSON.stringify(this.value);this.#render();
 }
 formDisabledCallback(disabled){for(const key of ['start','end','preview'])this.#bits[key].disabled=disabled;}
 #render(){
  const {start,end,preview,arc,hand,output,status}=this.#bits;
  const a=asMin(start.value),b=asMin(end.value),p=Number(preview.value);
  const complete=a!==null&&b!==null,len=complete?(b-a+1440)%1440:0;
  const quiet=complete&&len>0&&(p-a+1440)%1440<len;
  output.textContent=clock(p);preview.setAttribute('aria-valuetext',clock(p));
  hand.style.transform=`rotate(${p/4}deg)`;
  if(len>0){
   const [x,y]=point(a,63),[u,v]=point(b,63);
   arc.setAttribute('d',`M ${x} ${y} A 63 63 0 ${len>720?1:0} 1 ${u} ${v}`);
  }else arc.removeAttribute('d');
  status.dataset.quiet=String(quiet);
  status.textContent=!complete?'Enter both quiet-hour times.':!len?'Equal times: no quiet period.':
   quiet?'Quiet at this local time.':'Not quiet at this local time.';
  this.#form.setFormValue(complete?JSON.stringify(this.value):null);
 }
}
if(!customElements.get('atlas-quiet-hours'))customElements.define('atlas-quiet-hours',AtlasQuietHours);
