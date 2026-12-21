const hardware = new URL('./route-switchboard.webp', import.meta.url).href;
const modes=['major','all'];
function node(tag,cls,label=''){const d=document.createElement(tag);if(cls)d.className=cls;if(label)d.textContent=label;return d;}
export class AtlasRouteSubscription extends HTMLElement {
 static formAssociated=true;
 #form=this.attachInternals();
 #routes=[];
 #prefs=[];
 #widgets=[];
 #panel;
 #status;
 #disabled=false;
 constructor(){
  super();
  const root=this.attachShadow({mode:'open'});
  root.innerHTML=`<style>
  :host{display:block;container-type:inline-size;color:#172e54;font:500 1rem/1.35 system-ui}
  *{box-sizing:border-box}h2,p{margin:0}
  .case{position:relative;isolation:isolate;background:#2b5595;border:1px solid #849dbf;padding:clamp(.65rem,4cqi,1.5rem)}
  .photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1}
  .board{max-width:34rem;margin:clamp(.4rem,4cqi,1.15rem) auto 0;border:1px solid #8ca2c0;background:#f6f9fe;box-shadow:0 .49rem 1.4rem #122e58a0;padding:clamp(.59rem,3.45cqi,1.1rem)}
  .plate{font:740 .65rem/1.35 ui-monospace,monospace;letter-spacing:.13em;text-transform:uppercase;color:#365982}
  h2{font-size:clamp(1.27rem,5cqi,2rem);line-height:1.05;letter-spacing:-.052em;margin:.22rem 0 .55rem}
  .units{display:grid;gap:.33rem}
  .unit{display:grid;grid-template-columns:minmax(0,1fr) minmax(6.7rem,.62fr);gap:.36rem;padding:.3rem .4rem;border:1px solid #9eb2d0;
    background:#f0f4f9;align-items:center;min-height:54px}
  .unit:has(input:checked){background:#fff5d8;border-left:4px solid #956316;padding-left:calc(.4rem - 3px)}
  .switch{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:.45rem;min-height:44px;font-size:.8rem;font-weight:740;cursor:pointer}
  .name{overflow-wrap:anywhere}
  input{appearance:none;width:39px;height:24px;border:1px solid #526d93;background:#e0e8f3;position:relative;margin:0;border-radius:3px;cursor:pointer}
  input:before{content:'';position:absolute;inset:2px auto 2px 2px;width:17px;background:#416592;border:1px solid #29446e;transition:transform .18s cubic-bezier(.3,.72,.28,1)}
  input:checked:before{transform:translateX(16px);background:#e2ae4d;border-color:#805415}
  input:disabled{cursor:default;opacity:.7}
  input:focus-visible,select:focus-visible{outline:2px solid #275896;outline-offset:2px}
  .level{display:grid;gap:.09rem;font-size:.66rem;color:#435b7e;font-weight:710;min-width:0}
  select{min-height:44px;width:100%;min-width:0;background:#fff;border:1px solid #8da5c8;color:#173763;font:inherit;padding:.12rem .2rem}
  select:disabled{background:#e7ebf2;color:#455c7c}
  [role=status]{font-size:.76rem;font-weight:730;color:#344f76;margin:.36rem 0}
  .note{font-size:.69rem;color:#476181;margin-top:.35rem}
  @media(prefers-reduced-motion:reduce){input:before{transition:none}}
  </style><div class="case"><img class="photo" alt="" aria-hidden="true"><div class="board">
  <p class="plate">Alert settings · draft only</p><h2>Route subscription</h2>
  <p role="status"></p><div class="units"></div>
  <p class="note">This is a preference draft. No alerts are sent.</p></div></div>`;
  this.#panel=root.querySelector('.units');this.#status=root.querySelector('[role=status]');
  root.querySelector('img').src=hardware;this.#build();
 }
 set lines(value){
  const seen=new Set();
  this.#routes=(Array.isArray(value)?value.slice(0,30):[]).flatMap(line=>{
   const id=line?.id,name=typeof line?.name==='string'?line.name.trim().slice(0,75):'';
   if(typeof id!=='string'||!/^[A-Za-z0-9_-]{1,36}$/.test(id)||seen.has(id)||!name)return [];
   seen.add(id);return [{id,name,enabled:line.enabled===true,level:modes.includes(line.level)?line.level:'major'}];
  });
  this.formResetCallback();
 }
 get value(){return Object.fromEntries(this.#routes.flatMap((r,i)=>this.#prefs[i]?.enabled?[[r.id,this.#prefs[i].level]]:[]));}
 formResetCallback(){this.#prefs=this.#routes.map(r=>({enabled:r.enabled,level:r.level}));this.#build();}
 formDisabledCallback(disabled){this.#disabled=disabled;this.#update();}
 #build(){
  this.#panel.replaceChildren();this.#widgets=[];
  for(const [i,row] of this.#routes.entries()){
   const unit=node('div','unit'),toggle=node('label','switch'),input=node('input'),caption=node('span','name',row.name),
    label=node('label','level','Alert level'),select=node('select');
   input.type='checkbox';input.setAttribute('role','switch');input.checked=this.#prefs[i].enabled;
   input.setAttribute('aria-label','Follow '+row.name);
   select.setAttribute('aria-label','Alert level for '+row.name);
   for(const v of modes){const option=node('option','',v==='major'?'Major only':'All updates');option.value=v;select.append(option);}
   select.value=this.#prefs[i].level;
   for(const field of [input,select]){
    field.addEventListener('input',event=>event.stopPropagation());
    field.addEventListener('change',event=>{
      event.stopPropagation();
      if(field.disabled||this.#disabled)return;
      const prior=this.#prefs[i],level=select.value;
      if(!modes.includes(level)||(input.checked===prior.enabled&&level===prior.level))return;
      this.#prefs[i]={enabled:input.checked,level};this.#update();
      this.dispatchEvent(new CustomEvent('change',{bubbles:true,composed:true,detail:{line:row.id,value:this.value}}));
    });
   }
   toggle.append(input,caption);label.append(select);unit.append(toggle,label);this.#panel.append(unit);
   this.#widgets.push({input,select});
  }
  this.#update();
 }
 #update(){
  for(const [i,{input,select}] of this.#widgets.entries()){
   input.disabled=this.#disabled;
   select.disabled=this.#disabled||!this.#prefs[i].enabled;
  }
  const followed=Object.keys(this.value).length;
  this.#status.textContent=!this.#routes.length?'No lines supplied.':`${followed} of ${this.#routes.length} lines followed`;
  this.#form.setFormValue(this.#routes.length?JSON.stringify(this.value):null);
 }
}
if(!customElements.get('atlas-route-subscription'))customElements.define('atlas-route-subscription',AtlasRouteSubscription);
