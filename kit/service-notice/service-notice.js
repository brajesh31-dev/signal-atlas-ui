const asset = name => new URL(name, import.meta.url).href;
const states={normal:'Running',degraded:'Limited',outage:'Suspended'};
export class AtlasServiceNotice extends HTMLElement {
  #services=[]; #active=null; #selected=null; #scope=''; #updated=''; #cancel=()=>{}; #render=()=>{};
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
        status:Object.hasOwn(states,s.status)?s.status:'normal',explanation:String(s.explanation??''),alternative:String(s.alternative??''),route:Array.isArray(s.route)&&s.route.length===3?s.route.map(v=>String(v).slice(0,22)):null}];
    });
    if (!this.#services.some(s=>s.id===this.#active&&this.#expandable(s))) this.#active=null;
    this.#cancel();
    this.#render();
  }
  constructor(){
    super();
    const root=this.attachShadow({mode:'open'});
    root.innerHTML=`<style>:host{display:block;container-type:inline-size;color:#12264e;font:500 1rem/1.42 system-ui}
*{box-sizing:border-box}[hidden]{display:none!important}p,h2,h3{margin:0}
.board{--ink:#12264e;--blue:#1743c9;--edge:#a9bddc;--muted:#3c587a;--open:0;border:1px solid #8ca7ce;border-top:.5rem solid var(--blue);background:#fbfdff;box-shadow:0 .7rem 2rem #10284f2b}
.head{display:flex;justify-content:space-between;align-items:center;gap:.7rem;padding:1.16rem 1.25rem .93rem;border-bottom:1px solid var(--edge)}
.kicker,.code,.status,.state,.slot,.stop-label{font:750 .68rem/1.32 ui-monospace,monospace;letter-spacing:.09em;text-transform:uppercase}
.kicker,.slot{color:var(--muted)}
h2#title{font:800 clamp(1.75rem,6vw,2.95rem)/1 system-ui;letter-spacing:-.066em;margin-top:.28rem}
.tools{display:flex;align-items:center;gap:.43rem}
.code{background:var(--blue);color:#fff;padding:.43rem .48rem;border-radius:.2rem}
button{font:inherit;cursor:pointer;color:inherit;min-height:2.75rem;touch-action:manipulation}
.sound{font:700 .67rem/1.2 ui-monospace,monospace;white-space:nowrap;border:1px solid var(--edge);background:#f5f9ff;padding:.37rem .47rem;border-radius:.2rem}
button:focus-visible{outline:.17rem solid #1743c9;outline-offset:.13rem}
.notice{display:flex;justify-content:space-between;align-items:center;gap:.8rem;padding:.63rem 1.24rem;background:#f1f6ff;border-bottom:1px solid var(--edge)}
.notice strong{font-size:.88rem}.status{color:#342600;background:#ffda68;border:1px solid #b48a35;padding:.18rem .34rem;white-space:nowrap}
.scene{margin:0;padding:.78rem 1.1rem .7rem;background:#e8eff9 var(--plate) center/cover;border-bottom:1px solid #9ab1d4}
.cutaway{position:relative;border:1px solid #90a8cc;border-bottom:.25rem solid #7d9bc2;background:#edf4fe;overflow:hidden;isolation:isolate}
.cutaway svg{display:block;width:100%;height:auto;aspect-ratio:640/238;background:repeating-linear-gradient(0deg,#fff0 0 17px,#8ca7ce18 17px 18px)}
.direct,.alt,.connector{fill:none;stroke-linecap:round;stroke-linejoin:round}
.direct{stroke:#244d95;stroke-width:7}.blocked{stroke:#6e5c35;stroke-width:5;stroke-dasharray:6 8;opacity:.62}
.alt{stroke:#a7c0e4;stroke-width:7}.connector{stroke:#1743c9;stroke-width:7;stroke-dasharray:100;stroke-dashoffset:calc((1 - var(--open)) * 100px)}
.board[data-open=true]:not([data-grab=true]) .connector{transition:stroke-dashoffset .45s .13s cubic-bezier(.21,.72,.22,1)}
.board[data-open=false]:not([data-grab=true]) .connector{transition:stroke-dashoffset .21s ease-in}
.station{fill:#fff;stroke:#173979;stroke-width:3}.alt-station{fill:#f4f8ff;stroke:#5b7fac;stroke-width:2.5}
.board[data-open=true] .alt-station{stroke:#1743c9;fill:#ffda68}
.stop-label{font-size:17px;letter-spacing:.03em;fill:#1e3e71}.small-svg{font:750 12px ui-monospace,monospace;letter-spacing:.09em;fill:#526885}
.drawer{position:absolute;z-index:2;top:41%;left:30%;width:40%;height:39%;transform:translateY(calc(var(--open) * 57%));transition:transform .31s cubic-bezier(.19,.79,.27,1.10)}
.board[data-grab=true] .drawer{transition:none}
.shutter{position:absolute;inset:8% 0 -3%;display:grid;place-items:center;padding-top:22%;border:1px solid #355181;border-top:.29rem solid #f5f8ff;border-bottom:.29rem solid #234778;background:repeating-linear-gradient(0deg,#61769b 0 1px,#d8e4f4 1px 10px,#a0b7d5 10px 12px,#eaf1fa 12px 14px);box-shadow:inset 0 0 0 .12rem #8ca8cc,0 .44rem .55rem #223d6b47;color:#143168}
.shutter::after,.shutter::before{content:"";position:absolute;top:.29rem;bottom:.25rem;width:.18rem;background:#2e4b7a;opacity:.65}
.shutter::before{left:.28rem}.shutter::after{right:.28rem}
.slot{padding:.15rem .3rem;background:#eaf1faf0;border:1px solid #7393bf;text-align:center;font-size:clamp(.44rem,1.77vw,.68rem);line-height:1.12}
.pull{position:absolute;left:50%;top:8%;width:min(81%,12rem);transform:translate(-50%,-42%);padding:0;border:0;display:grid;place-items:center;background:none;cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none;min-height:2.75rem}
.pull img{width:100%;height:auto;aspect-ratio:5 / 1;object-fit:fill;pointer-events:none;filter:drop-shadow(0 2px 3px #172d5a83)}
.board[data-grab=true] .pull{cursor:grabbing}
.scene-note{display:flex;justify-content:space-between;align-items:center;gap:.5rem;color:#264778;margin-top:.48rem;font-size:.75rem;font-weight:700}
.scene-note .state{letter-spacing:.04em;text-align:right}
.instructions{padding:.8rem 1.25rem .88rem;display:flex;align-items:center;justify-content:space-between;gap:.7rem}
.instructions h3{font:760 .99rem/1.25 system-ui;color:#17336a}.instructions p{font-size:.82rem;color:#3c567a;margin-top:.18rem}
.toggle{border:1px solid #2348b7;background:#1743c9;color:#fff;min-height:2.75rem;font:750 .81rem/1.2 system-ui;padding:.4rem .58rem;flex:0 0 auto}
.board[data-open=true] .toggle{background:#edf3ff;color:#193d9e}
@container(max-width:31rem){.head,.notice,.scene,.instructions{padding-inline:.72rem}.code{display:none}.notice strong{font-size:.79rem}.notice{gap:.4rem}.status{font-size:.6rem}.cutaway svg{aspect-ratio:640/290}.slot{padding:.11rem .22rem}.instructions{align-items:flex-start}.toggle{max-width:7rem}.scene-note{font-size:.69rem}}
@media(prefers-reduced-motion:reduce){.drawer,.connector{transition:none!important}}

.notice{flex-wrap:wrap}.notice label{display:flex;align-items:center;gap:.45rem;max-width:100%;min-width:0}.notice select{font:inherit;font-size:.82rem;color:#12264e;background:#fbfdff;border:1px solid #829ec8;border-radius:.2rem;min-height:2.75rem;min-width:0;max-width:100%;padding:.25rem .4rem}.status[data-state=normal]{color:#284263;background:#eef4fd;border-color:#9caecd}.notice+footer{border-top:1px solid var(--edge)}footer{padding:.55rem .8rem;color:#3c587a;font-size:.75rem}.instructions>div{min-width:0;overflow-wrap:anywhere}.board[data-detour=false] :is(.alt,.connector,.alt-station,.stop-label){visibility:hidden}.slot{max-width:91%;overflow-wrap:anywhere}
</style>
<section class="board" data-open="false" aria-labelledby="title">
 <header class="head"><div><div class="kicker">Signal Atlas · 02</div><h2 id="title">Service notice</h2></div><div class="tools"><button class="sound" type="button" aria-label="Service notice sound" aria-pressed="true">Sound on</button><span class="code" aria-hidden="true">SN</span></div></header>
 <div class="notice"><label><strong>Service</strong><select aria-label="Service line"></select></label><span class="status" role="status"></span></div>
 <figure class="scene" hidden>
 <div class="cutaway">
 <svg viewBox="0 0 640 238" preserveAspectRatio="none" role="img" aria-label="Illustrative diagram of a service interruption">
 <path class="direct" d="M74 62H224m192 0H566"/>
 <path class="direct blocked" d="M225 62H414"/>
 <path d="M311 53l18 18m0-18-18 18" stroke="#775415" stroke-width="3" stroke-linecap="round"/>
 <text x="320" y="40" text-anchor="middle" class="small-svg">INTERRUPTION</text>
 <path class="alt" d="M106 62h66q14 0 24 13l39 38q10 10 25 10h120q15 0 25-10l39-38q10-13 24-13h66"/>
 <path class="connector" pathLength="100" d="M106 62h66q14 0 24 13l39 38q10 10 25 10h120q15 0 25-10l39-38q10-13 24-13h66"/>
 <circle class="station" cx="106" cy="62" r="8"/><circle class="station" cx="534" cy="62" r="8"/><circle class="alt-station" cx="320" cy="123" r="7"/>
 <text x="75" y="99" class="stop-label">Start</text><text x="567" y="99" text-anchor="end" class="stop-label">Destination</text>
 <text x="320" y="108" text-anchor="middle" class="stop-label">Alternate stop</text>
 </svg>
 <div class="drawer"><div class="shutter" aria-hidden="true"><span class="slot">Shuttle route under panel</span></div><button class="pull" type="button" aria-label="Detour shutter" aria-describedby="instructions" aria-controls="detail" aria-expanded="false"><img alt=""></button></div>
 </div>
 <figcaption class="scene-note"><span id="instructions">Drag down to reveal the detour, up to tuck it away.</span><span class="state">Illustrative route</span></figcaption>
 </figure>
 <div class="instructions"><div id="detail" role="status" aria-live="polite"><h3></h3><p></p><p class="advice"></p></div><button type="button" class="toggle" aria-expanded="false" aria-controls="detail">Show detour ↓</button></div>
<footer hidden></footer>
</section>
`;
    const board=root.querySelector('.board'),pull=root.querySelector('.pull'),toggle=root.querySelector('.toggle'),
      sound=root.querySelector('.sound'),detail=root.querySelector('#detail'),slot=root.querySelector('.slot'),
      select=root.querySelector('select'),figure=root.querySelector('figure'),status=root.querySelector('.status'),
      title=detail.querySelector('h3'),copy=detail.querySelector('p'),advice=detail.querySelector('.advice'),
      footer=root.querySelector('footer'),stops=[...root.querySelectorAll('.stop-label')];
    board.style.setProperty('--plate','url("'+asset('./notice-enamel.webp')+'")');
    pull.querySelector('img').src=asset('./shutter-pull.webp');
    let drag=null,suppress=false,audio=null;
    const service=()=>this.#services.find(s=>s.id===this.#selected);
    const expanded=()=>this.#active!==null;
    const clamp=n=>Math.min(1,Math.max(0,n));
    const set=n=>board.style.setProperty('--open',String(n));
    const prepare=()=>{if(sound.getAttribute('aria-pressed')==='false')return;
      try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}};
    const clack=on=>{if(sound.getAttribute('aria-pressed')==='false'||audio?.state!=='running')return;
      for(const [delay,pitch] of (on?[[0,146],[.042,260]]:[[0,228],[.052,127]])){
        const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain(),end=t+.067;
        o.type='triangle';o.frequency.setValueAtTime(pitch,t);o.frequency.exponentialRampToValueAtTime(pitch*.64,end);
        g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.11,t+.003);g.gain.exponentialRampToValueAtTime(.0001,end);
        o.connect(g).connect(audio.destination);o.start(t);o.stop(end);o.onended=()=>{o.disconnect();g.disconnect();};
      }
    };
    const sync=()=>{
      const s=service(),open=expanded(),can=Boolean(s&&this.#expandable(s));
      set(Number(open));board.dataset.open=String(open);figure.hidden=!can;toggle.hidden=!can;
      select.disabled=!s;status.textContent=s?states[s.status]:'No status';status.dataset.state=s?.status??'normal';
      for(const b of [pull,toggle])b.setAttribute('aria-expanded',String(open));
      const detour=Boolean(s?.alternative);
      title.textContent=s?open?(detour?'Replacement route':'Service details'):s.name:'No service information provided';
      copy.textContent=open?(s?.explanation??''):can?'Open the shutter for '+(detour?'the replacement route.':'service details.'):'';
      advice.textContent=open?(s?.alternative??''):'';
      slot.textContent=open?(detour?'Detour revealed':'Notice open'):(detour?'Shuttle route under panel':'Service notice under panel');
      toggle.textContent=open?'Close notice ↑':detour?'Show detour ↓':'Open notice ↓';
      root.querySelector('#instructions').textContent=detour?'Drag down to reveal the detour, up to tuck it away.':'Drag down for details, up to close.';
      board.dataset.detour=String(detour);
      ['Start','Destination','Alternate stop'].forEach((label,i)=>stops[i].textContent=s?.route?.[i]??label);
      root.querySelector('svg').setAttribute('aria-label',s?.route?.length?'Illustrative detour: '+s.route[0]+' to '+s.route[1]+' via '+s.route[2]:'Illustrative diagram of a service interruption and detour');
    };
    const commit=(next,audible=true)=>{
      const id=next&&service()&&this.#expandable(service())?this.#selected:null, previous=this.#active;
      if(id===previous){set(Number(expanded()));return;}
      this.#active=id;sync();if(audible)clack(expanded());
      this.dispatchEvent(new CustomEvent('servicechange',{bubbles:true,composed:true,detail:{service:id,previous}}));
    };
    const stop=(e,release)=>{
      if(!drag||(e&&e.pointerId!==drag.id))return;
      const active=drag;drag=null;board.dataset.grab='false';
      if(pull.hasPointerCapture(active.id))pull.releasePointerCapture(active.id);
      if(active.moved||!release){suppress=true;setTimeout(()=>{suppress=false;},130);}
      commit(release&&active.moved?active.amount>=.52:expanded());
    };
    this.#cancel=()=>stop(null,false);
    this.#render=()=>{
      if(this.#active!==null)this.#selected=this.#active;
      if(!this.#services.some(s=>s.id===this.#selected))
        this.#selected=(this.#services.find(s=>this.#expandable(s))??this.#services[0])?.id??null;
      select.replaceChildren(...this.#services.map(s=>new Option(s.code+' · '+s.name+' · '+states[s.status],s.id)));
      if(this.#selected!==null)select.value=this.#selected;
      footer.textContent=[this.#scope,this.#updated].filter(Boolean).join(' · ');footer.hidden=!footer.textContent;sync();
    };
    select.addEventListener('change',()=>{
      this.#cancel();this.#selected=select.value;
      if(expanded())commit(false,false);else sync();
    });
    pull.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||drag)return;
      const travel=root.querySelector('.drawer').getBoundingClientRect().height*.57;
      drag={id:e.pointerId,y:e.clientY,travel,amount:Number(expanded()),moved:false};
      board.dataset.grab='true';prepare();pull.setPointerCapture(e.pointerId);
    });
    pull.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const dy=e.clientY-drag.y;drag.moved||=Math.abs(dy)>6;
      drag.amount=clamp(Number(expanded())+dy/Math.max(29,drag.travel));if(drag.moved)set(drag.amount);
    });
    pull.addEventListener('pointerup',e=>stop(e,true));
    for(const type of ['pointercancel','lostpointercapture'])pull.addEventListener(type,e=>stop(e,false));
    pull.addEventListener('click',e=>{if(suppress&&e.detail>0){e.preventDefault();return;}prepare();commit(!expanded());});
    toggle.addEventListener('click',()=>{this.#cancel();prepare();commit(!expanded());});
    root.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&(drag||expanded())&&e.target!==select){
        e.preventDefault();if(drag)this.#cancel();else{prepare();commit(false);pull.focus({preventScroll:true});}
      }
      if(!drag&&e.target===pull&&(e.key==='ArrowDown'||e.key==='ArrowUp')){
        e.preventDefault();prepare();commit(e.key==='ArrowDown');
      }
    });
    sound.addEventListener('click',()=>{
      const on=sound.getAttribute('aria-pressed')!=='true';
      if(!on&&audio?.state==='running')audio.suspend().catch(()=>{});
      sound.textContent=on?'Sound on':'Sound off';sound.setAttribute('aria-pressed',String(on));
    });
  }
  connectedCallback(){this.#render();}
  disconnectedCallback(){this.#cancel();}
  #expandable(s){return s.status!=='normal'&&Boolean(s.explanation||s.alternative);}
}
if(!customElements.get('atlas-service-notice'))customElements.define('atlas-service-notice',AtlasServiceNotice);
