const planArt = new URL('./itinerary-board.webp', import.meta.url).href;
const key = s=>typeof s==='string' && /^[A-Za-z0-9_-]{1,40}$/.test(s);
const text=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
const stamp=n=>Number.isSafeInteger(n) && Math.abs(n)<=8.64e15;
const when=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',year:'numeric',month:'short',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function make(tag, cls, label=''){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(label)node.textContent=label;
  return node;
}
export class AtlasReservationSummary extends HTMLElement {
  static formAssociated=true;
  #form=this.attachInternals();
  #disabled=false;
  #legs=[];
  #picks=[];
  #value=null;
  #bits;
  constructor(){
    super();
    const root=this.attachShadow({mode:'open'});
    root.innerHTML=`<style>
    :host{display:block;container-type:inline-size;color:#172d55;font:500 1rem/1.4 system-ui}
    *{box-sizing:border-box}h2,p{margin:0}
    .board{position:relative;isolation:isolate;background:#335c98;padding:clamp(.65rem,4cqi,1.55rem);border:1px solid #8ea7c7}
    .photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1}
    .sheet{max-width:35rem;margin:clamp(.75rem,7cqi,2.35rem) auto 0;background:#fffbee;border:1px solid #97aac7;
      box-shadow:0 .68rem 1.4rem #14346688;padding:clamp(.65rem,3.25cqi,1.12rem)}
    .plate{font:730 .65rem/1.35 ui-monospace,monospace;letter-spacing:.13em;text-transform:uppercase;color:#375a8e}
    h2{font-size:clamp(1.25rem,5cqi,2.15rem);letter-spacing:-.058em;line-height:1.05;margin:.2rem 0 .57rem}
    .manifest{margin:0;padding:0;list-style:none}
    .leg{position:relative;margin-left:.35rem;border-left:2px solid #6b87b5;padding:0 0 .54rem .65rem;min-width:0}
    .leg:last-child{padding-bottom:0}.leg:before{content:'';position:absolute;left:-.27rem;top:.91rem;width:.43rem;height:.43rem;background:#28599c;border-radius:50%}
    details{border-bottom:1px dashed #8499b9;background:#f3f6fc}
    summary{min-height:44px;padding:.51rem .39rem;color:#1c3d72;cursor:pointer;font-size:.81rem;font-weight:730;overflow-wrap:anywhere}
    summary:focus-visible,select:focus-visible{outline:2px solid #2054a0;outline-offset:2px}
    .trip{padding:.43rem .5rem .54rem}.time{font:730 .75rem/1.5 ui-monospace,monospace;color:#203f6d}
    .route{font-size:.77rem;color:#375578;margin:.17rem 0 .38rem}
    label{display:grid;gap:.16rem;font-size:.76rem;font-weight:720}
    select{min-width:0;width:100%;min-height:44px;padding:.25rem .35rem;color:#173763;background:#fff;border:1px solid #859fc6;font:inherit}
    .stamp{background:#e6eef9;border-left:4px solid #3866a3;padding:.5rem .63rem;margin:.62rem 0 .33rem;font-size:.79rem;font-weight:740}
    .stamp[data-ready=false]{background:#fff0c8;border-color:#a46a15}
    .note{color:#455c7d;font-size:.69rem}
    details[open] .trip{animation:apply .21s ease-out both}
    @keyframes apply{from{opacity:.58;transform:translateY(-3px)}to{opacity:1;transform:none}}
    @media(prefers-reduced-motion:reduce){details[open] .trip{animation:none}}
    </style><div class="board"><img class="photo" alt="" aria-hidden="true"><div class="sheet">
    <p class="plate">Journey review · before booking</p><h2>Reservation summary</h2><ol class="manifest"></ol>
    <p class="stamp" role="status"></p><p class="note">Times are UTC. This review does not create a reservation.</p>
    </div></div>`;
    this.#bits={manifest:root.querySelector('ol'),status:root.querySelector('[role=status]')};
    root.querySelector('img').src=planArt;
    this.#rebuild();
  }
  set journey(value){
    this.#legs=[];
    const seen=new Set();
    if(Array.isArray(value)&&value.length && value.length<=8){
      for(const track of value){
        const {id,options,selected}=track||{};
        const label=text(track?.label,70);
        if(!key(id)||!label||seen.has(id)||!Array.isArray(options)||!options.length||options.length>10)break;
        seen.add(id);
        const copies=[];
        const ids=new Set();
        for(const option of options){
          const {id,from,to,startsAt,endsAt}=option||{};
          const name=text(option?.label,70);
          if(!key(id)||ids.has(id)||!name||!key(from)||!key(to)||!stamp(startsAt)||!stamp(endsAt)||startsAt>=endsAt)break;
          const origin=text(option?.origin,60)||from,destination=text(option?.destination,60)||to;
          ids.add(id); copies.push({id,name,from,to,startsAt,endsAt,origin,destination});
        }
        if(copies.length!==options.length)break;
        this.#legs.push({id,label,copies,initial:ids.has(selected)?selected:copies[0].id});
      }
      if(this.#legs.length!==value.length)this.#legs=[];
    }
    this.formResetCallback();
  }
  get value(){return this.#value?{...this.#value}:null;}
  formResetCallback(){
    this.#picks=this.#legs.map(l=>l.initial);
    this.#rebuild();
  }
  formDisabledCallback(disabled){
    this.#disabled=disabled;
    this.#bits.manifest.querySelectorAll('select').forEach(s=>s.disabled=disabled);
  }
  #rebuild(){
    const manifest=this.#bits.manifest;
    manifest.replaceChildren();
    this.#legs.forEach((leg,index)=>{
      const item=make('li','leg'),details=make('details'),summary=make('summary'),
        trip=make('div','trip'),route=make('p','route'),time=make('p','time'),
        label=make('label','','Service for '+leg.label),select=make('select');
      select.disabled=this.#disabled;
      for(const line of leg.copies){
        const option=make('option','',line.name);
        option.value=line.id;
        select.append(option);
      }
      select.value=this.#picks[index];
      const paint=()=>{
        const row=leg.copies.find(o=>o.id===this.#picks[index]);
        summary.textContent=`${leg.label} · ${row.name}`;
        route.textContent=`${row.origin} to ${row.destination}`;
        time.textContent=`${when.format(row.startsAt)} → ${when.format(row.endsAt)}`;
      };
      paint();
      select.addEventListener('input',event=>event.stopPropagation());
      select.addEventListener('change',event=>{
        event.stopPropagation();
        if(this.#disabled || !leg.copies.some(o=>o.id===select.value) || this.#picks[index]===select.value)return;
        this.#picks[index]=select.value;paint();this.#review();
        this.dispatchEvent(new CustomEvent('change',{bubbles:true,composed:true,
          detail:{leg:leg.id,service:select.value,value:this.value}}));
      });
      label.append(select);trip.append(time,route,label);details.append(summary,trip);item.append(details);manifest.append(item);
    });
    this.#review();
  }
  #review(){
    const chosen=this.#legs.map((l,index)=>l.copies.find(o=>o.id===this.#picks[index]));
    let issue=chosen.length?'':'No valid itinerary supplied.';
    for(let i=1;i<chosen.length&&!issue;i++){
      if(chosen[i-1].to!==chosen[i].from)issue=`Legs ${i} and ${i+1} do not connect at the same station.`;
      else if(chosen[i].startsAt < chosen[i-1].endsAt)issue=`Legs ${i} and ${i+1} overlap in time.`;
    }
    this.#value=issue?null:Object.fromEntries(this.#legs.map((l,i)=>[l.id,this.#picks[i]]));
    this.#form.setFormValue(this.#value?JSON.stringify(this.#value):null);
    this.#bits.status.dataset.ready=String(!issue);
    this.#bits.status.textContent=issue||'Itinerary connects. Review each leg before booking.';
  }
}
if(!customElements.get('atlas-reservation-summary'))customElements.define('atlas-reservation-summary',AtlasReservationSummary);
