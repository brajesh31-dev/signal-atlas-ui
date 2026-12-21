const photo = new URL('./assistance-callpoint.webp', import.meta.url).href;
const modes=[['boarding','Help getting on or off'],['guidance','Guidance to the platform'],['step-free','Help finding a step-free route']];
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const css=`
:host{display:block;color:#1a3055;font:500 .94rem/1.42 system-ui}
*{box-sizing:border-box}select,input,button{font:inherit;color:inherit}
.panel{background:#fbfcff;border:1px solid #9eb1d1;border-radius:.65rem;overflow:hidden}
.head{display:flex;justify-content:space-between;align-items:baseline;gap:.55rem;padding:.84rem 1rem;background:#204885;color:#fff}.head span{font:740 .68rem ui-monospace,monospace}
.grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:.85rem;padding:.86rem 1rem;align-items:start}
.fields{border:0;margin:0;padding:0;min-inline-size:0}
select{width:100%;min-width:0;background:#fff;border:1px solid #849ac0;border-radius:.3rem;padding:.55rem;min-height:2.75rem}
.select-label{display:grid;gap:.22rem;font-weight:710;font-size:.84rem}
fieldset.items{border:1px solid #9eb4d4;border-radius:.32rem;margin:.6rem 0 0;padding:.26rem .48rem;min-inline-size:0}
fieldset.items legend{font-size:.77rem;font-weight:725;padding-inline:.2rem}
.item,.include{display:flex;gap:.45rem;align-items:center;min-height:2.55rem;padding:.2rem .32rem}
.item+label{border-top:1px solid #e3eaf5}
input[type=checkbox]{accent-color:#244e97;min-width:1.1rem;min-height:1.1rem;flex:none}
:where(input,select):focus-visible{outline:2px solid #244e97;outline-offset:2px}
.include{margin-top:.55rem;border:1px solid #aa9b67;border-radius:.3rem;background:#fff7dc;font-size:.83rem;font-weight:690}
.include:has(input:disabled){border-color:#b8c2d4;background:#f2f5fb;color:#465a78}
.notes{margin:.53rem 0 0;font-size:.76rem;color:#465a78}
.board{padding:0;margin:0;border:1px solid #a7b8d2;border-radius:.39rem;overflow:hidden;background:#edf2fa}
.board img{width:100%;height:7.5rem;display:block;object-fit:cover;object-position:49% 55%}
.readout{display:grid;gap:.4rem;padding:.56rem .62rem}
.readout span{display:flex;align-items:center;gap:.42rem;min-width:0;font-size:.76rem;font-weight:670;overflow-wrap:anywhere}
.light{display:inline-block;width:.75rem;height:.75rem;border:1px solid #7590ba;border-radius:50%;background:#c0cada;flex:none}
.readout [data-on] .light{background:#f4cd46;border-color:#967123;box-shadow:0 0 6px #e9ab2699}
.status{margin:.08rem .62rem .65rem;min-height:1.5em;font-size:.8rem;color:#334f77}
@keyframes settle{0%{box-shadow:0 0 0 #e9ab2600}48%{box-shadow:0 0 11px #e9ab26aa}100%{box-shadow:0 0 6px #e9ab2699}}
@media(prefers-reduced-motion:no-preference){.readout [data-on] .light{animation:settle .22s ease-out both}}
@media(max-width:500px){.grid{grid-template-columns:minmax(0,1fr)}.board img{height:5rem}}
`;
class AtlasAssistedTravelRequest extends HTMLElement{
  static formAssociated=true;
  #root=this.attachShadow({mode:'open'});#internals=this.attachInternals();
  #stations=new Map();#station;#include;#fields;#controls=[];#rows=[];#status;#disabled=false;
  connectedCallback(){
    if(this.#station)return;
    this.#root.innerHTML=`<style>${css}</style><section class="panel" aria-label="Assisted travel request">
      <div class="head"><strong>Assisted travel</strong><span>PLATFORM CALL POINT</span></div>
      <div class="grid"><fieldset class="fields">
        <label class="select-label">Meet at station<select></select></label>
        <fieldset class="items"><legend>What help would you like?</legend></fieldset>
        <label class="include"><input type="checkbox">Include this request in the form</label>
        <p class="notes">Choose practical help only. Don’t enter medical or contact details. This draft does not book assistance.</p>
      </fieldset>
      <figure class="board"><img src="${photo}" alt=""><figcaption>
      <div class="readout" aria-hidden="true"></div><p class="status" role="status"></p></figcaption></figure>
      </div>
    </section>`;
    this.#fields=this.#root.querySelector('.fields');this.#station=this.#root.querySelector('select');
    this.#include=this.#root.querySelector('.include input');this.#status=this.#root.querySelector('.status');
    const items=this.#root.querySelector('.items'),readout=this.#root.querySelector('.readout');
    for(const [id,text] of modes){
      const label=document.createElement('label'),box=document.createElement('input');label.className='item';
      box.type='checkbox';box.value=id;label.append(box,document.createTextNode(text));items.append(label);
      const row=document.createElement('span'),lamp=document.createElement('i');lamp.className='light';
      row.append(lamp,document.createTextNode(text));readout.append(row);
      this.#controls.push(box);this.#rows.push(row);
      box.addEventListener('change',()=>this.#edit());
    }
    this.#station.addEventListener('change',()=>this.#edit());
    this.#include.addEventListener('change',()=>{this.#render();this.#notify()});
    this.#fillStations();this.#render();
  }
  set stations(rows){
    const clean=new Map();
    for(const r of Array.isArray(rows)?rows:[])if(typeof r?.id==='string'&&slug.test(r.id)&&typeof r.label==='string'&&r.label.trim()&&!clean.has(r.id))clean.set(r.id,r.label.trim());
    this.#stations=clean;
    if(this.#station){this.#include.checked=false;this.#fillStations();this.#render();}
  }
  get request(){
    if(!this.#station||this.#disabled||!this.#include.checked||!this.#eligible())return null;
    return {station:this.#station.value,assistance:this.#selected()};
  }
  #selected(){return this.#controls.filter(c=>c.checked).map(c=>c.value)}
  #eligible(){return this.#stations.has(this.#station.value)&&this.#selected().length>0}
  #fillStations(){
    const prior=this.#station.value;
    this.#station.replaceChildren(new Option('Choose a station',''),...[...this.#stations].map(([id,label])=>new Option(label,id)));
    this.#station.value=this.#stations.has(prior)?prior:'';
  }
  formDisabledCallback(disabled){this.#disabled=disabled;if(this.#station)this.#render();}
  formResetCallback(){
    if(!this.#station)return;
    this.#station.value='';this.#include.checked=false;
    for(const c of this.#controls)c.checked=false;
    this.#render();
  }
  #edit(){this.#include.checked=false;this.#render();this.#notify();}
  #render(){
    this.#fields.disabled=this.#disabled;
    this.#include.disabled=!this.#eligible()||this.#disabled;
    this.#rows.forEach((r,i)=>r.toggleAttribute('data-on',this.#controls[i].checked));
    const r=this.request;
    this.#internals.setFormValue(r?JSON.stringify(r):null);
    this.#status.textContent=this.#disabled?'Assistance request unavailable.':r?'Included in this form. Not booked.':
      this.#eligible()?'Draft only. Choose whether to include it.':'Choose a station and the help you need.';
  }
  #notify(){this.dispatchEvent(new CustomEvent('atlas-assistance-change',{bubbles:true,composed:true,detail:{request:this.request}}));}
}
if(!customElements.get('atlas-assisted-travel-request'))customElements.define('atlas-assisted-travel-request',AtlasAssistedTravelRequest);
