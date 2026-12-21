const wicket = new URL('./parcel-wicket.webp', import.meta.url).href;
const dateFormatter=new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const validDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const validMinute=x=>Number.isInteger(x)&&x>=0&&x<=1440;
const time=x=>[Math.floor(x/60),x%60].map(i=>String(i).padStart(2,'0')).join(':');
const span=w=>time(w.opens)+'–'+(w.closes===1440?'00:00 next day':time(w.closes));

export class AtlasPickupWindow extends HTMLElement{
 static formAssociated=true;
 #internals=this.attachInternals();
 #root=this.attachShadow({mode:'open'});
 #windows=[];
 #date='';
 #value='';
 #disabled=false;
 constructor(){
   super();
   this.#root.innerHTML=`<style>
   :host{display:block;color:#122d52;font:500 .88rem/1.35 system-ui}
   *{box-sizing:border-box}section{overflow:hidden;border:1px solid #9eb4d1;border-radius:4px;background:#fbfcff}
   .form-head{background:#e8f0fc;display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid #aec4e1}
   .title{padding:.78rem .82rem .86rem;border-right:1px solid #b2c6df}
   h2{line-height:1.04;font-size:clamp(1.6rem,4.6vw,2.2rem);letter-spacing:-.055em;margin:.17rem 0 .5rem}
   .caption{font:740 .66rem/1.2 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.13em;color:#315583}
   figure{position:relative;margin:0;min-height:8rem;background:#d8e5f1}
   img{display:block;width:100%;height:100%;position:absolute;object-fit:cover;object-position:60% 54%}
   label{font-weight:720}
   select{width:100%;min-height:44px;padding:.28rem;display:block;color:#122d52;background:white;border:1px solid #809fc5;font:inherit;border-radius:3px;margin-top:.22rem}
   .schedule{list-style:none;margin:0;padding:.65rem .8rem;display:grid;gap:.32rem}
   .schedule button{position:relative;display:grid;grid-template-columns:minmax(7.1rem,auto) 1fr auto;align-items:center;gap:.39rem;width:100%;text-align:left;min-height:46px;padding:.29rem .55rem .29rem .78rem;color:inherit;background:#fff;border:1px solid #aec4e0;border-left:3px solid #7795b9;font:inherit;cursor:pointer}
   .schedule button:disabled{color:#415676;background:#f0f3f8;cursor:not-allowed}
   .schedule button[aria-pressed=true]{background:#e2edff;border-color:#27589d}
   .schedule time{font:740 .76rem/1.4 ui-monospace,monospace}
   .state{font-size:.69rem;text-align:right;overflow-wrap:anywhere}
   button:focus-visible,select:focus-visible{outline:2px solid #194d92;outline-offset:2px}
   .empty{margin:0;padding:.7rem .83rem;color:#3c5574}
   .ticket{min-height:2.4rem;position:relative;border-top:1px dashed #9ab5d7;background:#e8f1ff;padding:.56rem .82rem;color:#254b82;font-weight:650}
   output[data-selected=true]{display:inline-block;animation:feed .21s ease-out both}
   @keyframes feed{from{transform:translateY(4px);opacity:.62}to{transform:translateY(0);opacity:1}}
   @media(max-width:32rem){.form-head{grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr)}.title{padding:.7rem .6rem}.schedule{padding:.6rem}.schedule button{grid-template-columns:minmax(0,auto) 1fr;gap:.32rem}.schedule .state{grid-column:2}}
   @media(prefers-reduced-motion:reduce){output[data-selected=true]{animation:none}}
   </style>
   <section aria-label="Staffed pickup appointment"><div class="form-head">
    <div class="title"><span class="caption">Parcel collection</span><h2>Pickup window</h2><label for="day">Station-local date</label><select id="day"></select></div>
    <figure><img src="${wicket}" alt="" width="780" height="520"></figure>
   </div><ul class="schedule" aria-label="Staffed appointment windows"></ul><p class="empty" hidden>No times listed for this date.</p><div class="ticket"><output aria-live="polite"></output></div></section>`;
   this.#root.querySelector('select').addEventListener('change',e=>{
     this.#date=e.target.value;
     if(this.#value)this.#choose('');
     else this.#render();
   });
   const list=this.#root.querySelector('.schedule');
   list.addEventListener('click',e=>{
     const b=e.target.closest('button[data-window]');
     if(!b||b.disabled)return;
     this.#choose(this.#value===b.dataset.window?'':b.dataset.window);
     [...list.querySelectorAll('button')].find(n=>n.dataset.window===b.dataset.window)?.focus();
   });
 }
 connectedCallback(){this.formResetCallback();}
 set windows(values){
   const first=this.#windows.length===0;
   const seen=new Set();
   this.#windows=(Array.isArray(values)?values:[]).flatMap(w=>{
     if(typeof w?.id!=='string'||!w.id.trim()||seen.has(w.id)||!validDate(w.date)||!validMinute(w.opens)||!validMinute(w.closes)||w.opens>=w.closes)return [];
     seen.add(w.id);
     return [{id:w.id,date:w.date,opens:w.opens,closes:w.closes,status:['open','full','closed'].includes(w.status)?w.status:'unknown',desk:typeof w.desk==='string'?w.desk:'Pickup desk'}];
   }).sort((a,b)=>a.date.localeCompare(b.date)||a.opens-b.opens||a.closes-b.closes||a.id.localeCompare(b.id));
   if(first&&this.#windows.length){this.formResetCallback();return;}
   const target=this.#windows.find(w=>w.id===this.#value&&w.status==='open');
   const preferred=this.getAttribute('default-date');
   if(!this.#windows.some(w=>w.date===this.#date))this.#date=this.#windows.some(w=>w.date===preferred)?preferred:this.#windows[0]?.date??'';
   if(!target||target.date!==this.#date)this.#value='';
   this.#render();
 }
 get value(){return this.#value;}
 set value(id){
   const w=this.#windows.find(w=>w.id===id&&w.status==='open');
   if(w){this.#date=w.date;this.#value=w.id;}else this.#value='';
   this.#render();
 }
 get date(){return this.#date;}
 formDisabledCallback(disabled){this.#disabled=disabled;this.#render();}
 formResetCallback(){
   const preferred=this.getAttribute('default-date');
   this.#date=this.#windows.some(w=>w.date===preferred)?preferred:this.#windows[0]?.date??'';
   this.value=this.getAttribute('default-value');
 }
 formStateRestoreCallback(id){this.value=id;}
 #choose(id){
   const previous=this.#value;
   this.value=id;
   if(this.#value!==previous)this.dispatchEvent(new CustomEvent('change',{bubbles:true,composed:true,detail:{value:this.#value,previous,date:this.#date}}));
 }
 #render(){
   const day=this.#root.querySelector('select'), dates=[...new Set(this.#windows.map(w=>w.date))], rows=this.#windows.filter(w=>w.date===this.#date), chosen=rows.find(w=>w.id===this.#value);
   day.replaceChildren(...(dates.length?dates.map(d=>new Option(dateFormatter.format(new Date(d)),d)):[new Option('No dates listed','')]));
   day.value=this.#date;day.disabled=this.#disabled||!dates.length;
   const states={open:'Available',full:'Full',closed:'Closed',unknown:'Unconfirmed'};
   const slots=rows.map(w=>{
     const li=document.createElement('li'), button=document.createElement('button'), hour=document.createElement('time'), desk=document.createElement('span'), status=document.createElement('span');
     button.type='button';button.dataset.window=w.id;button.disabled=this.#disabled||w.status!=='open';button.setAttribute('aria-pressed',String(w===chosen));
     hour.textContent=span(w);desk.textContent=w.desk;status.className='state';status.textContent=states[w.status];
     button.append(hour,desk,status);li.append(button);return li;
   });
   this.#root.querySelector('.schedule').replaceChildren(...slots);
   this.#root.querySelector('.empty').hidden=rows.length>0;
   const output=this.#root.querySelector('output');
   output.dataset.selected=String(Boolean(chosen));
   output.textContent=chosen?`${span(chosen)}, ${chosen.desk}. Selected only; no booking made.`:'Choose an available staffed pickup window.';
   this.#internals.setFormValue(!this.#disabled&&chosen?chosen.id:null);
 }
}
if(!customElements.get('atlas-pickup-window'))customElements.define('atlas-pickup-window',AtlasPickupWindow);
