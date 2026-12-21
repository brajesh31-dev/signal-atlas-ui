const plate = new URL('./feedback-stamper.webp', import.meta.url).href;
const axes=[
  {id:'directions',title:'Directions',options:[['missing-sign','Missing sign'],['wrong-platform','Wrong platform shown'],['unclear-exit','Unclear exit']]},
  {id:'updates',title:'Service updates',options:[['missing-update','No update'],['late-update','Late update'],['conflicting-info','Conflicting information']]},
  {id:'access',title:'Access',options:[['step-free','Step-free route unavailable'],['lift-status','Lift status unclear'],['boarding-info','Boarding information missing']]}
];
const css=`
:host{display:block;color:#192f54;font:500 .94rem/1.4 system-ui}
*{box-sizing:border-box}button{font:inherit;color:inherit}
.panel{background:#f9fbff;border:1px solid #a5b6d0;border-radius:.65rem;overflow:hidden}
.head{display:flex;justify-content:space-between;align-items:baseline;gap:.5rem;padding:.8rem 1rem;background:#1c427f;color:white}
.head span{font:750 .67rem ui-monospace,monospace}
.body{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:1rem;padding:.9rem 1rem}
fieldset{margin:0 0 .75rem;padding:.45rem .5rem .5rem;min-inline-size:0;border:1px solid #a0b4d2;border-radius:.4rem}
legend{font-size:.79rem;font-weight:730;padding:0 .27rem}
.banks{display:flex;gap:.3rem;flex-wrap:wrap}
.chip{display:flex;position:relative;min-width:0;max-width:100%}
.chip input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}
.chip span{display:grid;min-height:2.5rem;padding:.4rem .48rem;align-items:center;text-align:left;background:#edf2fa;border:1px solid #9fb3d4;border-radius:.25rem;font-size:.78rem;overflow-wrap:anywhere}
.chip input:checked+span{background:#204785;color:white;border-color:#143769}
.chip input:focus-visible+span,button:focus-visible{outline:2px solid #1d53a8;outline-offset:2px}
.chip input:disabled+span{opacity:.6}
.example{position:relative;margin:0;align-self:start}
.example img{display:block;aspect-ratio:1.65;object-fit:cover;width:100%;border-radius:.32rem .32rem 0 0}
.stamp{min-height:4.1rem;margin:0 .35rem;background:#fff7df;border:1px solid #b9ad8e;padding:.58rem .65rem;box-shadow:0 3px 5px #17295220}
.stamp strong{display:block;overflow-wrap:anywhere}.stamp small{display:block;color:#3b5478}
.stamp[data-mark]{border-color:#868ca1;box-shadow:inset 4px 0 #e0ad25,0 3px 5px #17295220}
.action-row{display:flex;gap:.45rem;flex-wrap:wrap;align-items:center}
button{cursor:pointer;border:1px solid #8aa2c8;border-radius:.27rem;background:#e8effa;min-height:2.65rem;padding:.3rem .55rem;font-weight:700}
button:disabled{opacity:.57;cursor:default}
.status{min-height:1.3em;margin:.5rem 0 0;color:#355273;font-size:.8rem}
@keyframes mark{0%{transform:translateY(-.32rem) rotate(-1deg);opacity:.58}100%{transform:none;opacity:1}}
@media(prefers-reduced-motion:no-preference){.stamp.mark{animation:mark .24s cubic-bezier(.18,.72,.32,1) both}}
@media(max-width:540px){.body{grid-template-columns:minmax(0,1fr);gap:.55rem}.example img{aspect-ratio:2.65}}
`;
class AtlasServiceFeedback extends HTMLElement{
  static formAssociated=true;
  #root=this.attachShadow({mode:'open'});#internals=this.attachInternals();#category='directions';#reason='';
  #group;#issues;#stamp;#title;#sub;#status;#clear;#disabled=false;
  connectedCallback(){
    if(this.#group)return;
    this.#root.innerHTML=`<style>${css}</style><section class="panel" aria-label="Service feedback">
      <div class="head"><strong>Service feedback</strong><span>ISSUE STAMP</span></div>
      <div class="body"><div>
        <fieldset class="group"><legend>What went wrong?</legend><div class="banks"></div></fieldset>
        <fieldset class="issues"><legend>Pick the issue</legend><div class="banks"></div></fieldset>
        <div class="action-row"><button type="button">Clear issue</button></div>
        <p class="status" role="status"></p></div>
        <figure class="example"><img src="${plate}" alt=""><figcaption class="stamp"><strong></strong><small></small></figcaption></figure>
      </div></section>`;
    const el=s=>this.#root.querySelector(s);
    this.#group=el('.group');this.#issues=el('.issues');this.#stamp=el('.stamp');this.#title=el('.stamp strong');
    this.#sub=el('.stamp small');this.#status=el('.status');this.#clear=el('button');
    this.#bank(this.#group,'area',axes.map(a=>[a.id,a.title]),this.#category);
    this.#group.addEventListener('change',e=>{
      if(!this.#axis(e.target.value))return;
      const previous=this.#reason;
      this.#category=e.target.value;this.#reason='';this.#reasons();this.#render();
      this.#status.textContent=previous?'Issue cleared. Pick one for the new area.':'Pick an issue for this area.';
      this.#event();
    });
    this.#issues.addEventListener('change',e=>{
      if(!this.#axis(this.#category).options.some(([id])=>id===e.target.value))return;
      this.#reason=e.target.value;this.#render(true);
      this.#status.textContent='Issue ready. Nothing sent.';
      this.#event();
    });
    this.#clear.addEventListener('click',()=>{
      if(!this.#reason)return;
      this.#reason='';this.#reasons();this.#render();this.#issues.querySelector('input')?.focus();
      this.#status.textContent='Issue cleared.';this.#event();
    });
    this.#reasons();this.#render();
  }
  #axis(id){return axes.find(a=>a.id===id)}
  get value(){return this.#reason?{category:this.#category,issue:this.#reason}:null}
  set value(draft){
    const axis=this.#axis(draft?.category)??axes[0];
    this.#category=axis.id;
    this.#reason=axis.options.some(([id])=>id===draft?.issue)?draft.issue:'';
    if(this.#group){
      for(const e of this.#group.querySelectorAll('input'))e.checked=e.value===this.#category;
      this.#reasons();this.#status.textContent='';this.#render();
    }
  }
  formResetCallback(){this.value=null}
  formDisabledCallback(disabled){
    this.#disabled=disabled;if(this.#group)this.#render();
  }
  #bank(field,name,rows,checked){
    const bank=field.querySelector('.banks');bank.replaceChildren();
    for(const [id,text] of rows){
      const label=document.createElement('label'),input=document.createElement('input'),caption=document.createElement('span');
      label.className='chip';input.type='radio';input.name=name;input.value=id;input.checked=id===checked;
      caption.textContent=text;label.append(input,caption);bank.append(label);
    }
  }
  #reasons(){this.#bank(this.#issues,'issue',this.#axis(this.#category).options,this.#reason);}
  #render(animate=false){
    const axis=this.#axis(this.#category),match=axis.options.find(([id])=>id===this.#reason);
    this.#group.disabled=this.#disabled;this.#issues.disabled=this.#disabled;this.#clear.disabled=this.#disabled||!match;
    this.#internals.setFormValue(match&&!this.#disabled?JSON.stringify(this.value):null);
    this.#stamp.toggleAttribute('data-mark',Boolean(match));this.#stamp.classList.remove('mark');
    this.#title.textContent=match?match[1]:'No issue selected';this.#sub.textContent=axis.title;
    if(animate){void this.#stamp.offsetWidth;this.#stamp.classList.add('mark');}
  }
  #event(){this.dispatchEvent(new CustomEvent('atlas-feedback-change',{bubbles:true,composed:true,detail:{category:this.#category,value:this.value}}));}
}
if(!customElements.get('atlas-service-feedback'))customElements.define('atlas-service-feedback',AtlasServiceFeedback);
