const bayPhoto = new URL('./car-bike-bay.webp', import.meta.url).href;

export class AtlasBikeSpacePicker extends HTMLElement {
 static formAssociated = true;
 #internals = this.attachInternals();
 #root = this.attachShadow({mode:'open'});
 #spaces = [];
 #bike = 'standard';
 #value = '';
 #disabled = false;
 #types = {standard:'Standard bike',cargo:'Cargo bike',folding:'Folded bike'};

 constructor(){
   super();
   this.#root.innerHTML = `<style>
   :host{display:block;color:#142c52;font:500 .9rem/1.35 system-ui;isolation:isolate}
   *{box-sizing:border-box}section{background:#f9fbff;border:1px solid #a8b9d4;border-radius:4px;overflow:hidden}
   figure{position:relative;margin:0;min-height:8.4rem;height:clamp(8.4rem,27vw,14rem);isolation:isolate;background:#dbe5ef}
   img{width:100%;height:100%;object-fit:cover;object-position:center 56%;display:block}
   figcaption{position:absolute;bottom:.68rem;left:.75rem;background:#13366a;color:#fff;padding:.46rem .72rem;box-shadow:2px 2px 0 #efe197;font:750 .66rem/1.3 ui-monospace,monospace;letter-spacing:.13em}
   .bench{display:grid;grid-template-columns:minmax(9.6rem,.75fr) minmax(0,1.6fr)}
   .measure{background:#edf3fb;padding:1rem;border-right:1px solid #bfd0e5}
   h2{font-size:1.25rem;line-height:1.08;letter-spacing:-.045em;margin:0 0 .8rem}
   label,strong{font-weight:760}
   select{font:inherit;color:inherit;background:#fff;border:1px solid #7894b9;border-radius:2px;margin-top:.28rem;padding:.45rem .35rem;width:100%;min-height:44px}
   p{margin:.5rem 0 0;font-size:.78rem;color:#3a5273}
   .track{padding:.66rem .84rem;background:linear-gradient(90deg,transparent 2.25rem,#c6d5ea 2.25rem 2.4rem,transparent 2.4rem)}
   ol{list-style:none;margin:0;padding:0;display:grid;gap:.42rem}
   button{width:100%;display:grid;grid-template-columns:2.05rem minmax(0,1fr) minmax(0,auto);gap:.55rem;align-items:center;text-align:left;font:inherit;color:inherit;border:1px solid #a4b7d0;border-radius:3px;background:#fff;padding:.42rem .48rem;min-height:50px;cursor:pointer}
   button:disabled{cursor:not-allowed;color:#3f5270;background:#f3f6fb}
   button[aria-pressed="true"]{border-color:#164b9a;box-shadow:inset 0 0 0 1px #164b9a;background:#e8f0ff}
   button:focus-visible,select:focus-visible{outline:2px solid #12489b;outline-offset:2px}
   .pin{background:#e8effa;color:#183a70;text-align:center;padding:.21rem .12rem;font:750 .76rem/1.35 ui-monospace,monospace;transition:color .16s,background .16s}
   [aria-pressed="true"] .pin{background:#14478f;color:#fff}
   .fit{max-width:8.5rem;overflow-wrap:anywhere;font-size:.7rem;text-align:right;color:#2f4a71}
   strong{overflow-wrap:anywhere}
   output{display:block;min-height:2.4rem;padding:.55rem .85rem .65rem;border-top:1px solid #c6d5e9;background:#eaf1fb;font-size:.8rem}
   @media(max-width:32rem){.bench{grid-template-columns:1fr}.measure{border-right:0;border-bottom:1px solid #bfd0e5;padding:.78rem}.track{padding:.68rem .72rem}}
   @media(prefers-reduced-motion:reduce){*{transition:none!important}}
   </style><section aria-label="Choose a bike space">
   <figure><img alt="" width="780" height="520" src="${bayPhoto}"><figcaption>ROLLING STOCK · BIKE BAY</figcaption></figure>
   <div class="bench"><div class="measure"><h2>Bike space picker</h2>
    <label for="equipment">What are you bringing?</label>
    <select id="equipment"><option value="standard">Standard bike</option><option value="cargo">Cargo bike</option><option value="folding">Folded bike</option></select>
    <p>Use reported fit and available spaces for this service.</p>
   </div><div class="track"><ol aria-label="Bike spaces"></ol></div></div><output aria-live="polite"></output></section>`;
   this.#root.querySelector('select').addEventListener('change', (ev)=>{
     this.#bike = ev.target.value;
     const cleared = this.#value && !this.#eligible(this.#spaces.find(s=>s.id===this.#value));
     if(cleared)this.#commit('');
     else this.#render();
   });
   this.#root.querySelector('ol').addEventListener('click',(ev)=>{
     const target=ev.target.closest('button[data-slot]');
     if(target&&!target.disabled){
       const id=target.dataset.slot;
       if(id!==this.#value){this.#commit(id);this.#root.querySelector('button[aria-pressed="true"]')?.focus();}
     }
   });
 }
 connectedCallback(){this.formResetCallback();}
 get value(){return this.#value;}
 set value(id){this.#value=this.#eligible(this.#spaces.find(s=>s.id===id))?id:'';this.#render();}
 get bikeType(){return this.#bike;}
 set bikeType(type){if(!Object.hasOwn(this.#types,type))return;this.#bike=type;if(!this.#eligible(this.#spaces.find(s=>s.id===this.#value)))this.#value='';this.#render();}
 set spaces(input){
   const seen=new Set();
   this.#spaces=(Array.isArray(input)?input:[]).flatMap(s=>{
     if(typeof s?.id!=='string'||!s.id.trim()||seen.has(s.id))return [];
     seen.add(s.id);
     return [{id:s.id,label:typeof s.label==='string'&&s.label.trim()?s.label:s.id,
       fits:Array.isArray(s.fits)?s.fits.filter(t=>Object.hasOwn(this.#types,t)):null,
       status:['open','taken','closed'].includes(s.status)?s.status:'unknown'}];
   });
   this.value=this.#value;
 }
 formDisabledCallback(disabled){this.#disabled=disabled;this.#render();}
 formResetCallback(){this.bikeType=Object.hasOwn(this.#types,this.getAttribute('default-bike'))?this.getAttribute('default-bike'):'standard';this.value=this.getAttribute('default-value');}
 formStateRestoreCallback(value){this.value=value;}
 #eligible(s){return s?.status==='open'&&s.fits?.includes(this.#bike)===true;}
 #commit(id){
   const previous=this.#value;
   this.value=id;
   if(this.#value!==previous)this.dispatchEvent(new CustomEvent('change',{bubbles:true,composed:true,detail:{value:this.#value,previous,bikeType:this.#bike}}));
 }
 #render(){
   const select=this.#root.querySelector('select');
   select.value=this.#bike;select.disabled=this.#disabled;
   const list=this.#root.querySelector('ol');
   const selected=this.#spaces.find(s=>s.id===this.#value);
   const items=this.#spaces.map((s,i)=>{
     const li=document.createElement('li'), b=document.createElement('button');
     const pin=document.createElement('span'), label=document.createElement('strong'), fit=document.createElement('span');
     pin.className='pin';pin.textContent=String(i+1).padStart(2,'0');pin.setAttribute('aria-hidden','true');
     label.textContent=s.label;fit.className='fit';
     fit.textContent=s.status==='closed'?'Closed':s.status==='taken'?'Occupied':s.status!=='open'?'Availability unconfirmed':s.fits===null?'Fit unconfirmed':s.fits.includes(this.#bike)?'Fits · available':'Does not fit';
     b.type='button';b.dataset.slot=s.id;b.disabled=this.#disabled||!this.#eligible(s);
     b.setAttribute('aria-pressed',String(s===selected));b.append(pin,label,fit);li.append(b);return li;
   });
   list.replaceChildren(...items);
   this.#internals.setFormValue(!this.#disabled&&selected?selected.id:null);
   this.#root.querySelector('output').textContent=selected?`${selected.label} selected. No booking made.`:this.#spaces.length===0?'No bike spaces reported.':this.#spaces.some(s=>this.#eligible(s))?'Choose an available space that fits.':'No reported available space fits this bike.';
 }
}
if(!customElements.get('atlas-bike-space-picker'))customElements.define('atlas-bike-space-picker',AtlasBikeSpacePicker);
