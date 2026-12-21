const trayPhoto = new URL('./ticket-tray.webp', import.meta.url).href;
const kinds = new Set(['upcoming','used','expired']);
const titleCase = s=>s[0].toUpperCase()+s.slice(1);
const txt=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
const format=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',year:'numeric',month:'short',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export class AtlasSavedTicketTray extends HTMLElement{
  #inventory=[];
  #selected='';
  #bits;
  constructor(){
    super();
    const root=this.attachShadow({mode:'open'});
    root.innerHTML=`<style>
    :host{display:block;container-type:inline-size;color:#152d55;font:500 1rem/1.4 system-ui}
    *{box-sizing:border-box}h2,h3,p{margin:0}[hidden]{display:none!important}
    .tray{position:relative;isolation:isolate;background:#274972;padding:clamp(.65rem,4cqi,1.65rem);border:1px solid #7c96ba}
    .photo{position:absolute;inset:0; width:100%;height:100%;object-fit:cover;z-index:-1}
    .face{max-width:35rem;margin:auto;background:#f7fafc;border:1px solid #8ca6cb;box-shadow:0 .55rem 1.5rem #132c5399;padding:clamp(.65rem,3.25cqi,1.15rem)}
    .serial{font:730 .64rem/1.3 ui-monospace,monospace;letter-spacing:.13em;text-transform:uppercase;color:#335a8a}
    h2{font-size:clamp(1.25rem,5cqi,2.075rem);letter-spacing:-.048em;line-height:1.05;margin:.23rem 0 .55rem}
    .controls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem}
    label.mode{display:grid;font-size:.74rem;font-weight:760;gap:.15rem}
    select{min-width:0;width:100%;min-height:44px;background:#fff;border:1px solid #7994bc;color:inherit;font:inherit;padding:.2rem .31rem}
    .bins{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.04fr);gap:.66rem;margin-top:.52rem;align-items:start}
    fieldset{min-width:0;border:0;margin:0;padding:0}
    legend{font-size:.74rem;margin:0 0 .12rem;font-weight:730}
    .roll{display:grid;gap:.25rem}
    .stub{display:grid;grid-template-columns:1rem minmax(0,1fr);align-items:center;gap:.4rem;padding:.35rem .42rem;background:#fff9e9;
      border:1px solid #9baec8;border-right:4px dotted #6581aa;min-height:44px;cursor:pointer}
    .stub:has(:checked){background:#fff0ba;border-color:#1e509c}
    .stub input{accent-color:#214f9a;margin:0}
    .stub b{font-size:.79rem;overflow-wrap:anywhere;display:block}
    .stub small{font:.66rem ui-monospace,monospace;color:#3f587d}
    input:focus-visible,select:focus-visible{outline:2px solid #1c4d9d;outline-offset:2px}
    .inspection{min-width:0;position:relative;background:#e4edfb;border-left:1px solid #9bafd0;padding:.62rem .64rem .66rem;border-bottom:3px solid #42669f;min-height:6rem}
    h3{margin:.22rem 0 .29rem;font-size:1rem;overflow-wrap:anywhere}
    .description,.depart{overflow-wrap:anywhere;font-size:.77rem;color:#334d71}
    .depart{font:660 .73rem/1.4 ui-monospace,monospace;margin-bottom:.3rem}
    .show{animation:slide-in .23s cubic-bezier(.23,.7,.22,1) both}
    @keyframes slide-in{from{opacity:.65;transform:translateX(-5px)}to{opacity:1;transform:none}}
    [role=status]{font-size:.75rem;color:#38547a;margin-top:.35rem}
    @container(max-width:400px){.bins{grid-template-columns:1fr}.inspection{min-height:4.8rem}}
    @media(prefers-reduced-motion:reduce){.show{animation:none}}
    </style><section class="tray"><img class="photo" alt="" aria-hidden="true"><div class="face">
    <p class="serial">Ticket collection</p><h2>Saved ticket tray</h2>
    <div class="controls">
      <label class="mode">Ticket status<select class="filter"><option value="all">All tickets</option><option value="upcoming">Upcoming</option><option value="used">Used</option><option value="expired">Expired</option></select></label>
      <label class="mode">Sort by<select class="order"><option value="date">Departure time</option><option value="name">Route name</option></select></label>
    </div><p role="status"></p><div class="bins"><fieldset><legend>Ticket stubs</legend><div class="roll"></div></fieldset>
    <article class="inspection" aria-live="polite" aria-atomic="true"><p class="serial">Ticket details</p><h3></h3><p class="depart"></p><p class="description"></p></article></div></div></section>`;
    const get=s=>root.querySelector(s);
    this.#bits={filter:get('.filter'),order:get('.order'),status:get('[role=status]'),roll:get('.roll'),
      inspection:get('.inspection'),title:get('h3'),departure:get('.depart'),description:get('.description')};
    get('img').src=trayPhoto;
    for(const input of [this.#bits.filter,this.#bits.order]){
      input.addEventListener('input',e=>e.stopPropagation());
      input.addEventListener('change',e=>{e.stopPropagation();const previous=this.value;this.#update();if(previous!==this.value)this.#emit(previous);});
    }
    this.#update();
  }
  set tickets(value){
    const seen=new Set();
    this.#inventory=(Array.isArray(value)?value.slice(0,30):[]).flatMap(t=>{
      const id=t?.id, name=txt(t?.route,75), detail=txt(t?.detail,150);
      const date=t?.departsAt,status=t?.status;
      if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,48}$/.test(id)||seen.has(id)||!name||!kinds.has(status)||
        !Number.isSafeInteger(date)||Math.abs(date)>8.64e15)return [];
      seen.add(id);return [{id,name,date,status,detail}];
    });
    this.#update();
  }
  get value(){return this.#selected;}
  #update(){
    const {filter,order,roll,status}=this.#bits;
    const view=this.#inventory.filter(t=>filter.value==='all'||t.status===filter.value);
    view.sort((a,b)=>(order.value==='name'?a.name.localeCompare(b.name,'en')||a.date-b.date:a.date-b.date)||a.id.localeCompare(b.id,'en'));
    if(!view.some(t=>t.id===this.value))this.#selected='';
    const fragment=document.createDocumentFragment();
    for(const t of view){
      const label=document.createElement('label');
      label.className='stub';
      const input=document.createElement('input');
      input.type='radio';input.name='ticket';input.value=t.id;input.checked=t.id===this.value;
      input.addEventListener('input',e=>e.stopPropagation());
      input.addEventListener('change',e=>{
        e.stopPropagation();
        if(!input.checked || this.value===t.id) return;
        const previous=this.value;this.#selected=t.id;this.#detail(t,true);
        this.#emit(previous);
      });
      const text=document.createElement('span');
      const name=document.createElement('b');name.textContent=t.name;
      const mark=document.createElement('small');mark.textContent=titleCase(t.status);
      text.append(name,mark);label.append(input,text);fragment.append(label);
    }
    roll.replaceChildren(fragment);
    status.textContent=view.length===1?'1 ticket shown':`${view.length} tickets shown`;
    this.#detail(view.find(t=>t.id===this.value));
  }
  #emit(previous){
    this.dispatchEvent(new CustomEvent('change',{bubbles:true,composed:true,detail:{value:this.value,previous}}));
  }
  #detail(t,animate=false){
    const {inspection,title,departure,description}=this.#bits;
    title.textContent=t?t.name:(this.#inventory.length?'Choose a ticket stub':'No tickets supplied');
    departure.textContent=t?format.format(t.date)+' UTC':'';
    description.textContent=t?t.detail||'No notes supplied.':'';
    inspection.classList.remove('show');
    if(animate){ void inspection.offsetWidth; inspection.classList.add('show'); }
  }
}
if(!customElements.get('atlas-saved-ticket-tray'))customElements.define('atlas-saved-ticket-tray',AtlasSavedTicketTray);
