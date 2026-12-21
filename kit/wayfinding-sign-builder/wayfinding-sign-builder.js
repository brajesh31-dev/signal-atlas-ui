const backing = new URL('./enamel-sign.webp', import.meta.url).href;
const directions=new Map([['left',['Left',180]],['ahead',['Straight ahead',-90]],['right',['Right',0]],['down',['Down',90]]]);
const clean=(v,max)=>typeof v==='string'?v.trim().replace(/\s+/g,' ').slice(0,max):'';
const css=`
:host{display:block;color:#173259;font:500 .91rem/1.46 system-ui}
*{box-sizing:border-box}input{font:inherit;color:inherit}
.panel{border:1px solid #92a9cd;border-radius:.57rem;overflow:hidden;background:#f8fbff}
header{display:flex;align-items:center;justify-content:space-between;gap:.5rem;padding:.67rem .82rem;background:#153a77;color:#fff}
header small{font:730 .69rem ui-monospace,monospace;text-align:right}
.preview{position:relative;isolation:isolate;margin:.75rem .8rem .52rem;min-height:8.9rem;display:grid;place-items:center;border:1px solid #6c8ab7;border-radius:.35rem;overflow:hidden;background:#123d84}
.preview img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;z-index:-2}
.preview::after{content:"";position:absolute;inset:15% 5%;background:#113a78e0;z-index:-1;border:1px solid #b2c5e0;border-radius:.2rem}
.sign-copy{display:flex;align-items:center;gap:.53rem;min-width:0;width:85%;padding:.46rem;color:white}
.arrow{display:block;width:2.7rem;height:2.7rem;flex:none;transform:rotate(var(--angle));transform-origin:center}
.arrow path{fill:none;stroke:#ffdb69;stroke-width:3.5;stroke-linecap:square;stroke-linejoin:round}
.copy{min-width:0}.copy strong,.copy span{display:block;overflow-wrap:anywhere}.copy strong{font-size:clamp(1.15rem,4.9vw,1.72rem);line-height:1.14;font-weight:810}
.copy span{font-size:.75rem;margin-top:.28rem;color:#e3edff}.copy span:empty{display:none}
@media(prefers-reduced-motion:no-preference){.arrow{transition:transform .32s cubic-bezier(.2,.68,.3,1)}}
.inner{padding:.24rem .8rem .7rem}.fields{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.55rem}
.fields label{display:grid;gap:.18rem;font-size:.76rem;font-weight:740}
.fields input{border:1px solid #718fbd;border-radius:.25rem;background:#fff;padding:.45rem;min-height:2.62rem;min-width:0;width:100%}
fieldset{margin:.48rem 0 .35rem;padding:.27rem .38rem .29rem;min-width:0;border:1px solid #adc1df}
legend{font-weight:730;font-size:.74rem}
.directions{display:flex;flex-wrap:wrap;gap:.1rem .65rem}.directions label{display:flex;align-items:center;gap:.22rem;min-height:2.36rem;font-size:.76rem}
.directions input{accent-color:#205796}
input:focus-visible{outline:2px solid #1958a2;outline-offset:2px}.status{font-size:.76rem;color:#39557c;margin:.26rem 0 0}
@media(max-width:455px){.fields{grid-template-columns:minmax(0,1fr)}}
`;
class AtlasWayfindingSignBuilder extends HTMLElement{
 static formAssociated=true;
 #internals=this.attachInternals();#root=this.attachShadow({mode:'open'});#initial={destination:'',detail:'',direction:'ahead'};#disabled=false;
 #dest;#detail;#direction;#arrow;#preview;#title;#subtitle;#status;
 connectedCallback(){
  if(this.#dest)return;
  this.#root.innerHTML=`<style>${css}</style><section class="panel" aria-label="Wayfinding sign builder">
   <header><strong>Wayfinding sign builder</strong><small>DRAFT FACE</small></header>
   <div class="preview" role="img"><img src="${backing}" alt=""><div class="sign-copy" aria-hidden="true">
   <svg class="arrow" viewBox="0 0 34 34" aria-hidden="true"><path d="M5 17 H28 M20 9 L28 17 L20 25"/></svg><div class="copy"><strong></strong><span></span></div></div></div>
   <div class="inner"><div class="fields"><label>Destination<input maxlength="48" autocomplete="off"></label><label>Supporting line<input maxlength="55" autocomplete="off"></label></div>
   <fieldset><legend>Direction arrow</legend><div class="directions"></div></fieldset><p class="status"></p></div></section>`;
  const q=s=>this.#root.querySelector(s);this.#dest=q('.fields label:first-child input');this.#detail=q('.fields label:last-child input');
  this.#direction=q('.directions');this.#arrow=q('.arrow');this.#preview=q('.preview');this.#title=q('.copy strong');this.#subtitle=q('.copy span');this.#status=q('.status');
  for(const [id,[name]] of directions){
    const label=document.createElement('label'),radio=document.createElement('input');radio.type='radio';radio.name='direction';radio.value=id;label.append(radio,name);this.#direction.append(label);
  }
  this.#root.addEventListener('input',()=>{if(!this.#disabled)this.#paint();});
  this.#root.addEventListener('change',e=>{e.stopPropagation();if(!this.#disabled){this.#paint();this.dispatchEvent(new Event('change',{bubbles:true,composed:true}));}});
  this.formResetCallback();
 }
 set sign(input){
  this.#initial={destination:clean(input?.destination,48),detail:clean(input?.detail,55),direction:directions.has(input?.direction)?input.direction:'ahead'};
  if(this.#dest)this.formResetCallback();
 }
 get value(){
  if(!this.#dest)return {...this.#initial};
  return {destination:clean(this.#dest.value,48),detail:clean(this.#detail.value,55),direction:this.#direction.querySelector(':checked')?.value||'ahead'};
 }
 formResetCallback(){
  if(!this.#dest)return;
  this.#dest.value=this.#initial.destination;this.#detail.value=this.#initial.detail;
  for(const r of this.#direction.querySelectorAll('input'))r.checked=r.value===this.#initial.direction;
  this.#disableControls();this.#paint();
 }
 formDisabledCallback(disabled){this.#disabled=disabled;if(this.#dest){this.#disableControls();this.#paint();}}
 #disableControls(){for(const x of this.#root.querySelectorAll('input'))x.disabled=this.#disabled;}
 #paint(){
  const v=this.value, [name,angle]=directions.get(v.direction);
  this.#title.textContent=v.destination||'Destination';this.#subtitle.textContent=v.detail;
  this.#arrow.style.setProperty('--angle',angle+'deg');
  this.#preview.setAttribute('aria-label',v.destination?name+' to '+v.destination+(v.detail?'. '+v.detail:''):'Blank draft sign. Arrow: '+name+'.');
  this.#status.textContent=v.destination?'Sign draft only. Nothing has been posted.':'Enter a destination to include this draft in a form.';
  this.#internals.setFormValue(!this.#disabled&&v.destination?JSON.stringify(v):null);
 }
}
if(!customElements.get('atlas-wayfinding-sign-builder'))customElements.define('atlas-wayfinding-sign-builder',AtlasWayfindingSignBuilder);
