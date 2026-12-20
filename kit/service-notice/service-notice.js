const asset = name => new URL(name, import.meta.url).href;
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};
const states = {normal: 'Running', degraded: 'Limited', outage: 'Suspended'};
export class AtlasServiceNotice extends HTMLElement {
  #services = []; #active = null; #scope = ''; #updated = ''; #audio;
  constructor() {
    super();
    const root = this.attachShadow({mode:'open'});
    root.innerHTML = `
<style>
:host{display:block;container-type:inline-size;color:#112752;font:500 .95rem/1.45 Arial,system-ui,sans-serif;--route:#1743c9;--edge:#c9d6e8;--muted:#4b5e7c;--paper:#fcfdff;--mono:ui-monospace,monospace}
*{box-sizing:border-box}[hidden]{display:none!important}
section.board{border:1px solid #91abd2;border-top:.49rem solid var(--route);background:var(--paper);box-shadow:0 .65rem 1.7rem #263a6215}
header{display:flex;justify-content:space-between;gap:.7rem;align-items:center;padding:1.15rem 1.35rem .95rem;background:#f9fcff;border-bottom:1px solid var(--edge)}
h2,p{margin:0}h2{margin-top:.3rem;font:780 clamp(1.65rem,6vw,2.8rem)/.98 system-ui;letter-spacing:-.07em}
.micro,.counter,footer{font:700 .68rem/1.4 var(--mono);text-transform:uppercase;letter-spacing:.10em;color:var(--muted)}
.tools{display:flex;align-items:center;gap:.4rem}
button{font:inherit;color:inherit;cursor:pointer}
.sound{min-height:2.75rem;padding:.34rem .5rem;background:white;color:#112752;border:1px solid var(--edge);border-radius:.22rem;font:700 .66rem var(--mono);white-space:nowrap}
.code{background:var(--route);color:white;font:770 .73rem/1 var(--mono);padding:.42rem .46rem;border-radius:.22rem}
.sheet{background:var(--plate) center/cover,#f3f7fd;padding:1.06rem 1.35rem 1.2rem}
.legend{display:flex;justify-content:space-between;gap:.5rem;align-items:center;margin-bottom:.5rem}.counter{text-align:right;letter-spacing:.035em}
.lines{list-style:none;margin:0;padding:0;border:1px solid #a7b9d4;background:#fcfdff;box-shadow:0 .27rem .5rem #142f5c16}
li+li{border-top:1px solid var(--edge)}
.trigger{display:grid;grid-template-columns:2.08rem minmax(0,1fr) auto 1.25rem;gap:.7rem;align-items:center;text-align:left;min-height:3.2rem;width:100%;padding:.28rem .72rem;background:transparent;border:0}
button.trigger:hover{background:#ecf3ff}.trigger strong{font:740 .94rem/1.2 system-ui;overflow-wrap:anywhere}
.badge{height:1.85rem;display:grid;place-items:center;background:#183994;color:#fff;font:770 .73rem var(--mono);border-radius:.14rem}
.trigger .state{color:#354d70;font:700 .7rem/1.2 var(--mono);white-space:nowrap}
li:not([data-state=normal]) .state{background:#ffe17b;color:#4b3600;padding:.22rem .33rem}
.arrow{font:760 1.18rem/1 var(--mono);text-align:center;color:var(--route);transition:rotate .28s cubic-bezier(.2,.72,.3,1)}
[aria-expanded=true] .arrow{rotate:90deg}
.roll{display:grid;grid-template-rows:0fr;transition:grid-template-rows .32s cubic-bezier(.24,.74,.23,1)}
li[data-open=true] .roll{grid-template-rows:1fr}
.roll-mask{overflow:hidden;min-height:0}
.roll-content{padding:.55rem .8rem .85rem;border-top:1px dashed #9fb5d6;background:#eef4ff;transform:translateY(-.6rem);transition:transform .33s cubic-bezier(.24,.78,.24,1)}
li[data-open=true] .roll-content{transform:none}
.reroute{width:100%;height:2.6rem;display:block;margin:.05rem 0 .1rem}
.reroute .track{stroke:#8a9ebf;stroke-width:2;stroke-dasharray:4 5;fill:none}
.reroute .detour{stroke:var(--route);stroke-width:3.6;stroke-linecap:round;fill:none;stroke-dasharray:100;stroke-dashoffset:100;transition:stroke-dashoffset .18s linear}
li[data-open=true] .detour{stroke-dashoffset:0;transition:stroke-dashoffset .47s .11s cubic-bezier(.22,.73,.3,1)}
.reroute .endpoint{fill:#fcfdff;stroke:#173d99;stroke-width:2}.reroute .gap{stroke:#6a4a01;stroke-width:2}
.copy{font-size:.86rem;color:#28426b}.copy+.copy{margin-top:.38rem}.copy strong{color:#112752}
footer{padding:.74rem 1.35rem;letter-spacing:.04em;border-top:1px solid var(--edge);overflow-wrap:anywhere}
:focus-visible{outline:3px solid var(--route);outline-offset:-3px}
@container(max-width:30rem){header,.sheet,footer{padding-inline:.78rem}.trigger{gap:.42rem;padding-inline:.47rem}.badge{height:1.55rem}.trigger .state{font-size:.67rem}.legend{align-items:flex-start}.code{display:none}}
@media(prefers-reduced-motion:reduce){.arrow,.roll,.roll-content,.reroute .detour{transition:none!important}}
</style>
<section class="board" aria-labelledby="notice-title">
<header><div><div class="micro">Signal Atlas · 02</div><h2 id="notice-title">Service notice</h2></div><div class="tools"><button type="button" class="sound" aria-label="Service notice sound" aria-pressed="true">Sound on</button><span class="code" aria-hidden="true">SN</span></div></header>
<div class="sheet"><div class="legend"><span class="micro">Service board</span><span class="counter" role="status"></span></div><ul class="lines" aria-label="Service lines"></ul><p class="empty" hidden>No service information provided.</p></div><footer></footer>
</section>`;
    root.querySelector('.sheet').style.setProperty('--plate', `url("${asset('./notice-enamel.webp')}")`);
    this.#audio = new Audio(asset('./notice-latch.wav'));
    this.#audio.preload = 'auto';
    this.#audio.volume = .48;
    root.querySelector('.sound').addEventListener('click', e => {
      const b=e.currentTarget, on=b.getAttribute('aria-pressed')!=='true';
      b.setAttribute('aria-pressed',String(on)); b.textContent=on?'Sound on':'Sound off';
      if(!on) this.#audio.pause();
    });
    root.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || this.#active === null) return;
      e.preventDefault();
      const button = this.#buttonFor(this.#active);
      this.#open(null);
      button?.focus({preventScroll:true});
    });
  }
  get activeService(){return this.#active;}
  set notice(value) {
    const data=value ?? {}, seen=new Set();
    this.#scope=String(data.scope??'');this.#updated=String(data.updated??'');
    this.#services=(Array.isArray(data.services)?data.services:[]).slice(0,12).flatMap((s,i)=>{
      if(!s||typeof s!=='object')return [];
      const id=String(s.id??i);
      if(seen.has(id))return [];
      seen.add(id);
      return [{id,code:String(s.code??i+1), name:String(s.name??'Service'),
        status:Object.hasOwn(states,s.status)?s.status:'normal',explanation:String(s.explanation??''),alternative:String(s.alternative??'')}];
    });
    if (!this.#services.some(s=>s.id===this.#active&&this.#expandable(s))) this.#active=null;
    this.#render();
  }
  connectedCallback(){this.#render();}
  #expandable(s){return s.status!=='normal'&&Boolean(s.explanation||s.alternative);}
  #buttonFor(id){return [...this.shadowRoot.querySelectorAll('button.trigger')].find(b=>b.dataset.id===id);}
  #sync(){
    for(const row of this.shadowRoot.querySelectorAll('li')){
      const open=this.#active!==null&&row.dataset.id===this.#active;
      row.dataset.open=String(open);
      row.querySelector('button')?.setAttribute('aria-expanded',String(open));
      const roll=row.querySelector('.roll');
      if(roll){roll.inert=!open;roll.setAttribute('aria-hidden',String(!open));}
    }
  }
  #open(id){
    const previous=this.#active;
    if(previous===id)return;
    this.#active=id;this.#sync();
    if(id!==null && this.shadowRoot.querySelector('.sound').getAttribute('aria-pressed')==='true'){
      this.#audio.currentTime=0;this.#audio.play().catch(()=>{});
    }
    this.dispatchEvent(new CustomEvent('servicechange',{bubbles:true,composed:true,detail:{service:id,previous}}));
  }
  #render(){
    const r=this.shadowRoot, list=r.querySelector('.lines'), focused=r.activeElement?.dataset.id;
    list.replaceChildren();list.hidden=!this.#services.length;r.querySelector('.empty').hidden=!!this.#services.length;
    const n=this.#services.filter(s=>s.status!=='normal').length;
    r.querySelector('.counter').textContent=this.#services.length?(n?`${n} ${n===1?'line':'lines'} affected`:'All lines running'):'No status available';
    const footer=r.querySelector('footer');footer.textContent=[this.#scope,this.#updated].filter(Boolean).join(' · ');footer.hidden=!footer.textContent;
    this.#services.forEach((s,i)=>{
      const row=el('li');row.dataset.id=s.id;row.dataset.state=s.status;
      const can=this.#expandable(s), control=el(can?'button':'div','trigger');
      const arrow=el('span','arrow',can?'›':'');arrow.setAttribute('aria-hidden','true');
      control.append(el('span','badge',s.code),el('strong','',s.name),el('span','state',states[s.status]),arrow);row.append(control);
      if(can){
        control.type='button';control.dataset.id=s.id;control.setAttribute('aria-controls','service-detail-'+i);
        control.addEventListener('click',()=>this.#open(this.#active===s.id?null:s.id));
        const roll=el('div','roll');roll.id='service-detail-'+i;
        const mask=el('div','roll-mask'), inside=el('div','roll-content');
        if(s.alternative)inside.insertAdjacentHTML('beforeend',`<svg class="reroute" viewBox="0 0 300 44" aria-hidden="true"><path class="track" d="M12 13H286"/><path class="detour" pathLength="100" d="M12 13H67Q74 13 80 19L96 34Q100 38 108 38H181Q190 38 195 33L210 19Q216 13 224 13H286"/><circle class="endpoint" cx="12" cy="13" r="5"/><circle class="endpoint" cx="286" cy="13" r="5"/><path class="gap" d="m146 9 8 8m0-8-8 8"/></svg>`);
        if(s.explanation)inside.append(el('p','copy',s.explanation));
        if(s.alternative){const p=el('p','copy');p.append(el('strong','','Use instead: '),document.createTextNode(s.alternative));inside.append(p);}
        mask.append(inside);roll.append(mask);row.append(roll);
      }
      list.append(row);
    });
    this.#sync();
    if(focused!==undefined)this.#buttonFor(focused)?.focus({preventScroll:true});
  }
}
if(!customElements.get('atlas-service-notice'))customElements.define('atlas-service-notice',AtlasServiceNotice);
