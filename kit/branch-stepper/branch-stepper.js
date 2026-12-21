const station={
 request:{title:'Request',no:'01',detail:'Start a workspace access request.',next:'Choose access route'},
 junction:{title:'Route',no:'02',detail:'Choose how this workspace grants access.',next:'Follow selected route'},
 approval:{title:'Approval',no:'03',detail:'This route requires a workspace owner to review the request.',next:'Go to review'},
 review:{title:'Review',no:'04',detail:'Review the route before finishing the example.',next:'Finish example'}
};
const paths={
 prefix:'M55 91H205',
 direct:'M205 91H568',
 approvalA:'M205 91H250Q263 91 273 103L321 153Q330 163 344 163H385',
 approvalB:'M385 163H443Q455 163 465 152L511 104Q523 91 537 91H568'
};
const cueUrls = {
  lock: new URL('./route-lock.wav', import.meta.url).href,
  return: new URL('./route-return.wav', import.meta.url).href,
};
const x={request:55,junction:205,approval:385,review:568},y={request:91,junction:91,approval:163,review:91};
export class AtlasBranchStepper extends HTMLElement{
 static formAssociated=true;
 #internals;#route=null;#preview=null;#current='request';#path=['request'];#done=false;#riderPath=[];#point={x:55,y:91};#frame=0;#drag=null;#angle=0;#angleFrame=0;#settle=0;#lastRoute=null;#sound=true;#ctx=null;#buffers=new Map();#preloads=new Map();
 constructor(){
  super();this.#internals=this.attachInternals();this.root=this.attachShadow({mode:'open'});
  this.root.innerHTML=`
  <style>
  :host{display:block;font:500 .95rem/1.45 'Arial',system-ui,sans-serif;--paper:#fcfdff;--ink:#112752;--muted:#4b5e7c;--edge:#c9d6e8;--route:#1743c9;--mono:ui-monospace,monospace;color:var(--ink)}
  *,*:before,*:after{box-sizing:border-box}[hidden]{display:none!important}
  .board{margin:0;background:var(--paper);border:1px solid #91abd2;border-top:.49rem solid var(--route);box-shadow:0 .65rem 1.7rem #263a6215}
  .board:focus-within{border-bottom-color:#5f82c4}
  .title{padding:1.15rem 1.35rem .92rem;border-bottom:1px solid var(--edge);display:flex;align-items:flex-end;justify-content:space-between;gap:.8rem;background:#f9fcff}
  .micro{font:700 .67rem/1.4 var(--mono);text-transform:uppercase;letter-spacing:.12em;color:var(--muted)}
  h1,h2,p{margin:0}h2{font:780 clamp(1.65rem,6vw,2.8rem)/.98 system-ui;letter-spacing:-.07em;margin-top:.3rem}
  .linecode{background:var(--route);color:#fff;align-self:center;padding:.4rem .48rem;font:770 .73rem/1 var(--mono);border-radius:.22rem}
  .map{position:relative;isolation:isolate;width:100%;aspect-ratio:640 / 270;background:repeating-linear-gradient(0deg,transparent 0 17px,#214b9124 17px 18px),var(--plate) center/cover;border-bottom:1px solid var(--edge);overflow:hidden}
  svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}svg text{font:bold 11px var(--mono);fill:var(--muted);letter-spacing:1.2px}
  .base{fill:none;stroke:#a6b5cc;stroke-width:5;stroke-dasharray:5 8;stroke-linecap:round}.def,.pass{fill:none;stroke-linecap:round;stroke-width:5}.def{stroke:#46608a;opacity:0}.pass{stroke:var(--route);stroke-dasharray:100;stroke-dashoffset:100;transition:stroke-dashoffset .44s cubic-bezier(.28,.74,.34,1);stroke-width:6}
  .map[data-plan=direct] .def.direct,.map[data-plan=approval] .def.approvalA,.map[data-plan=approval] .def.approvalB,.def.prefix{opacity:1}
  .map[data-plan=direct] .def.direct,.map[data-plan=approval] .def.approvalA,.map[data-plan=approval] .def.approvalB{stroke-dasharray:8 6}
  .pass.on{stroke-dashoffset:0}.state-caption{position:absolute;top:7%;left:5%;right:5%;display:flex;justify-content:space-between;gap:.5rem;align-items:flex-start}
  .state-caption span{font:700 clamp(.55rem,2.5vw,.73rem)/1.35 var(--mono);text-transform:uppercase;letter-spacing:.065em;color:var(--muted)}
  .state-caption .chosen{color:var(--route);text-align:right}
  .stop{appearance:none;text-align:center;position:absolute;left:var(--x);top:var(--y);transform:translate(-50%,-.87rem);border:0;background:none;color:var(--ink);padding:0;display:grid;place-items:center;justify-content:center;gap:.14rem;min-width:2.65rem;min-height:2.75rem;font:750 clamp(.66rem,3.2vw,.86rem)/1.2 system-ui;cursor:pointer}
  .stop i{display:grid;place-items:center;width:1.75rem;height:1.75rem;border-radius:50%;background:var(--paper);border:2px solid var(--ink);font:750 .64rem var(--mono);font-style:normal}
  .stop[aria-current=step] i{background:var(--route);border-color:var(--route);color:white;box-shadow:0 0 0 .22rem var(--paper),0 0 0 .33rem var(--route)}
  .stop[data-done=true]:not([aria-current=step]) i{border-color:var(--route);color:var(--route)}
  .stop[aria-disabled=true]{cursor:default;color:var(--muted)}.stop[aria-disabled=true] i{border-color:#647798;color:var(--muted)}
  .map[data-plan=direct] #approval i{border-style:dashed}.map[data-plan=direct] #approval span{text-decoration:line-through;color:#516581}
  .rider{position:absolute;left:var(--x);top:calc(var(--y) - 1.04rem);width:clamp(.54rem,2.2%,.95rem);height:auto;aspect-ratio:1;transform:translate(-50%,-50%);pointer-events:none;z-index:1;filter:hue-rotate(28deg) saturate(1.16) drop-shadow(0 1px 1px #132b6b47)}
  .interlock{pointer-events:none}
  .iron-bed{fill:none;stroke:#203b6e;stroke-width:14;stroke-linecap:round;stroke-linejoin:round}
  .iron-shine{fill:none;stroke:#b0c4df;stroke-width:9;stroke-linecap:round;stroke-linejoin:round}
  .rail-gap{fill:none;stroke:#203b6a;stroke-width:4;stroke-linecap:round}
  .rail-bed{fill:none;stroke:#eef5ff;stroke-width:1;stroke-linecap:round}
  .sleeper{fill:#405c88;opacity:.85}.bolt{fill:#d4e2f5;stroke:#1b335d;stroke-width:1.75}
  .link{fill:none;stroke:#2b4879;stroke-width:3.5;stroke-linecap:round;opacity:.84}
  .link-hi{fill:none;stroke:#d6e6fe;stroke-width:1.05;stroke-linecap:round;opacity:.94}
  .tongue-shadow{fill:none;stroke:#263c65;stroke-width:8;stroke-linecap:round}
  .tongue{fill:none;stroke:#d6e4f9;stroke-width:4;stroke-linecap:round}
  .contact-pad{fill:#d8e5fb;stroke:#24406b;stroke-width:1.2}
  .route-slide[data-near=direct] .contact-pad.up,.route-slide[data-near=approval] .contact-pad.down{fill:#ffe173}
  .map[data-locked=direct] .contact-pad.up,.map[data-locked=approval] .contact-pad.down{fill:#ffcf53;stroke:#493700}
  .map[data-locked]:not([data-locked=""]) .tongue{stroke:#ffc741;stroke-width:4.4}
  .switch-bay{position:absolute;left:23%;top:64%;width:24%;height:28%;z-index:2;pointer-events:none;isolation:isolate}
  .switch-label{position:absolute;right:99%;top:32%;white-space:nowrap;font:750 clamp(.48rem,1.62vw,.63rem) var(--mono);letter-spacing:.075em;color:var(--muted);text-transform:uppercase}
  .lever{appearance:none;background:none;border:0;position:absolute;top:44%;left:0%;width:100%;min-height:2.75rem;padding:0;transform:translateY(-50%) rotate(var(--throw,0deg));transform-origin:13% 50%;transition:transform .27s cubic-bezier(.2,.83,.33,1.07);touch-action:none;pointer-events:auto;cursor:grab}
  .lever img{display:block;width:100%;height:auto;aspect-ratio:3.6/1;object-fit:fill;pointer-events:none;filter:drop-shadow(1px 3px 2px #162e5774)}
  .lever[aria-disabled=true]{pointer-events:none;cursor:default}.lever[data-dragging]{transition:none;cursor:grabbing}.lever[data-linked]{transition:none}
  .switch-bay[data-action=lock] .lever{animation:lock-mark .27s cubic-bezier(.2,.77,.32,1)}
  @keyframes lock-mark{0%{transform:translateY(-50%) rotate(var(--throw)) scaleX(.96)}42%{transform:translateY(-50%) rotate(calc(var(--throw) + var(--rebound))) scaleX(1.025)}100%{transform:translateY(-50%) rotate(var(--throw)) scaleX(1)}}
  .contact{position:absolute;left:101%;top:43%;width:22%;height:48%;color:#ad7700;opacity:0;transform:translate(-50%,-50%) rotate(var(--throw));transform-origin:-250% 50%;overflow:visible}
  .contact path{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
  .switch-bay[data-action=lock] .contact{animation:mark-flare .33s ease-out}
  @keyframes mark-flare{0%{opacity:.95;scale:.65}18%{opacity:1}100%{opacity:0;scale:1.22}}
  .controls{display:flex;align-items:center;gap:.42rem}.sound{border-radius:.23rem;border:1px solid var(--edge);min-height:2.75rem;padding:.38rem .55rem;background:#f9fbff;color:var(--ink);cursor:pointer;font:700 .66rem/1 var(--mono);white-space:nowrap}
  .legend{max-width:90%}.assist{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;white-space:nowrap;clip-path:inset(50%);border:0}

  .legend{position:absolute;right:5%;bottom:5%;font:.66rem/1.1 var(--mono);color:var(--muted);display:flex;align-items:center;gap:.3rem}.legend:before{content:"";height:.18rem;width:1rem;background:repeating-linear-gradient(90deg,#536d96 0 4px,transparent 4px 7px)}
  .foot{padding:1.1rem 1.35rem 1.2rem;display:grid;gap:.72rem}
  .foot h3{font:750 1.02rem/1.2 system-ui;margin:0}.foot p{font-size:.86rem;color:var(--muted);margin-top:.18rem}
  fieldset{border:0;display:flex;flex-wrap:wrap;gap:.48rem;margin:0;padding:0;min-width:0}
  .route-picks{display:flex;gap:.35rem;flex-wrap:wrap}
  .route-picks button{border:1px solid var(--edge);background:#f5f9ff;color:var(--ink);min-height:2.75rem;padding:.4rem .6rem;cursor:pointer;font:750 .8rem/1.2 system-ui}
  .route-picks button[aria-pressed=true]{border-color:var(--route);background:#e8efff;color:#173ca7}
  .route-picks button:hover{border-color:var(--route)}
  .route-option{display:flex;gap:.4rem;align-items:center;cursor:pointer;font-size:.8rem;font-weight:680;min-height:2.75rem;padding:0 .62rem;border:1px solid var(--edge);background:#f5f9ff}
  input{accent-color:var(--route);margin:0}.route-option:has(:checked){border-color:var(--route);color:#173ca7}
  .actions{display:flex;align-items:center;justify-content:space-between;gap:.6rem;flex-wrap:wrap}
  .btn{border:1px solid var(--ink);min-height:2.75rem;padding:.48rem .65rem;background:transparent;color:var(--ink);font:750 .81rem/1.15 system-ui;cursor:pointer}
  .next{background:var(--route);color:#fff;border-color:var(--route)}.next:hover{background:#1539ae}.back:hover:not(:disabled){background:#edf3ff}.btn:disabled{opacity:.48;cursor:default}
  :focus-visible{outline:.16rem solid #244ec5;outline-offset:.16rem}
  @media(max-width:30rem){.title,.foot{padding-inline:.84rem}.map{aspect-ratio:640 / 290}.stop{transform:translate(-50%,-.73rem)}.stop i{width:1.46rem;height:1.46rem}.stop[aria-current=step] i{box-shadow:0 0 0 .12rem var(--paper),0 0 0 .2rem var(--route)}.legend{font-size:.55rem}.map svg{preserve-aspect-ratio:none}}
  @media(prefers-reduced-motion:reduce){.pass,.rider,.lever{transition:none!important}.contact,.switch-bay[data-action=lock] .lever{animation:none!important}}
  @media(max-width:30rem){.switch-bay{left:23%;top:64%;width:24%;height:28%}.contact{width:30%}.sound{padding:.34rem .4rem;font-size:.56rem}.controls{gap:.23rem}}

  .map[data-locked]:not([data-locked=""]) .state-caption .chosen{padding:.13rem .36rem;border-left:.19rem solid #e7a819;background:#fff2c4;color:#3c310c}
  .station-id{display:inline-flex;align-items:center;gap:.39rem}
  .station-id::before{content:'';width:.83rem;height:.53rem;background:linear-gradient(123deg,transparent 0 22%,var(--route) 23% 39%,transparent 40% 52%,var(--route) 53% 68%,transparent 69%)}
  .legend{color:#546889}
  .lever:focus-visible{outline:none}.switch-bay:has(.lever:focus-visible)::after{content:'';position:absolute;left:13%;top:44%;width:1.26rem;height:1.26rem;border:2px dashed #1743c9;transform:translate(-50%,-50%);pointer-events:none;border-radius:50%;box-shadow:0 0 0 2px #f8fcff99}
  </style>
  <section class="board" aria-labelledby="title">
  <div class="title"><div><div class="micro station-id">Signal Atlas · Metro</div><h2 id="title">Branch stepper</h2></div><div class="controls"><button type="button" class="sound" aria-label="Sound effects" aria-pressed="true">Sound on</button><span class="linecode" aria-hidden="true">R—04</span></div></div>
  <div class="map" data-plan="">
   <div class="state-caption"><span>Access request route</span><span class="chosen" aria-hidden="true"></span></div>
   <svg viewBox="0 0 640 270" preserveAspectRatio="none" aria-hidden="true">${Object.entries(paths).map(([id,d])=>`<path class="base" d="${d}"/><path class="def ${id}" d="${d}"/><path class="pass ${id}" d="${d}" pathLength="100"/>`).join('')}</svg>
   ${Object.keys(station).map(id=>`<button class="stop" type="button" id="${id}" aria-label="${station[id].title} step" style="--x:${x[id]/6.4}%;--y:${y[id]/2.7}%"><i aria-hidden="true">${station[id].no}</i><span>${station[id].title}</span></button>`).join('')}
   <svg class="interlock" viewBox="0 0 640 270" preserveAspectRatio="none" aria-hidden="true">
    <g>
     <rect class="sleeper" x="219" y="81" width="6" height="20" rx="1.2"/>
     <rect class="sleeper" x="232" y="80" width="6" height="23" rx="1.2"/>
     <rect class="sleeper" x="247" y="81" width="6" height="27" rx="1.2"/>
     <rect class="sleeper" x="268" y="82" width="5" height="40" rx="1.2"/>
     <path class="iron-bed" d="M225 91h72m-47 1q16 2 23 11l24 24"/>
     <path class="iron-shine" d="M225 91h72m-47 1q16 2 23 11l24 24"/>
     <path class="rail-gap" d="M225 91h72m-47 1q16 2 23 11l24 24"/>
     <path class="rail-bed" d="M225 91h72m-47 1q16 2 23 11l24 24"/>
    </g>
    <g class="route-slide">
     <path class="link" d="M170 206H223Q240 206 240 189V136L275 104"/>
     <path class="link-hi" d="M170 206H223Q240 206 240 189V136L275 104"/>
     <circle class="bolt" cx="170" cy="206" r="6.4"/><circle class="bolt" cx="240" cy="136" r="3.4"/>
     <circle class="contact-pad up" cx="288" cy="91" r="4.1"/><circle class="contact-pad down" cx="288" cy="118" r="4.1"/>
     <path class="tongue-shadow" d="M226 91Q252 91 275 104"/><path class="tongue" d="M226 91Q252 91 275 104"/>
    </g>
   </svg>
   <div class="switch-bay">
      <span class="switch-label" aria-hidden="true">Throw ↑ ↓</span>
      <button type="button" class="lever" aria-label="Route lever" aria-describedby="instructions"><img class="handle" alt=""></button>
      <svg class="contact" viewBox="0 0 28 28" aria-hidden="true"><path d="M14 9l6-5m-4 10 8 0m-10 4 6 5"/></svg>
   </div><img class="rider" alt="" aria-hidden="true">
   <div class="legend" aria-hidden="true">Not travelled</div>
  </div>
  <div class="foot"><div role="status"><h3></h3><p class="detail"></p></div>
  <p id="instructions" class="assist">Drag the lever up to Direct or down to Approval and release at a stop. Throw it the opposite way to reverse the route before finishing. With the keyboard, use Up for Direct, Down for Approval, or Enter to switch. Escape cancels.</p>
  <div class="route-picks" role="group" aria-label="Choose route without dragging"><button type="button" data-route="direct" aria-pressed="false">Direct</button><button type="button" data-route="approval" aria-pressed="false">Via approval</button></div>
  <div class="actions"><button type="button" class="btn back">← Back</button><button type="button" class="btn next"></button></div></div>
  </section>`;
  const q=s=>this.root.querySelector(s);this.map=q('.map');this.map.style.setProperty('--plate','url("'+new URL('./branch-plate.webp', import.meta.url).href+'")');this.rider=q('.rider');this.rider.src=new URL('./route-marker.webp', import.meta.url).href;this.lever=q('.lever');this.lever.querySelector('img').src=new URL('./interlock-handle.webp', import.meta.url).href;this.mechanism=q('.switch-bay');this.sound=q('.sound');this.next=q('.next');this.back=q('.back');
  this.routePicks=q('.route-picks');
  this.routePicks.addEventListener('click',e=>{const button=e.target.closest('button[data-route]');if(!button||!this.#canThrow()||this.#drag)return;this.#unlock();this.#commit(button.dataset.route);});
  this.next.addEventListener('click',()=>{this.#unlock();this.#forward();});this.back.addEventListener('click',()=>{this.#unlock();this.#back();});
  this.sound.addEventListener('click',()=>{this.#sound=!this.#sound;if(this.#sound)this.#unlock();this.#paint();});
  this.lever.addEventListener('pointerdown',e=>this.#grab(e));this.lever.addEventListener('pointermove',e=>this.#move(e));
  for(const t of ['pointerup','pointercancel','lostpointercapture'])this.lever.addEventListener(t,e=>this.#end(e,t==='pointerup'));
  this.lever.addEventListener('keydown',e=>{if(!this.#canThrow()||e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.key==='Escape'){e.preventDefault();this.#cancel();return;}
   if(e.repeat)return;
   const k={ArrowUp:'direct',ArrowLeft:'direct',Home:'direct',ArrowDown:'approval',ArrowRight:'approval',End:'approval'}[e.key];
   if(k){e.preventDefault();this.#unlock();this.#commit(k);}
   else if(e.key===' '||e.key==='Enter'){e.preventDefault();this.#unlock();this.#commit((this.#route??this.#lastRoute)==='direct'?'approval':'direct');}
  });
  this.nodes=Object.fromEntries([...this.root.querySelectorAll(".stop")].map(n=>[n.id,n]));
  for(const [id,n] of Object.entries(this.nodes))n.addEventListener('click',()=>{const i=this.#path.indexOf(id);if(i>=0&&id!==this.#current)this.#goBack(i);});

 }
 connectedCallback(){if(this.getAttribute('start-at')==='junction'&&this.#path.length===1){this.#current='junction';this.#path=['request','junction'];}this.#setAngle(0);for(const id of ['lock','return'])if(!this.#preloads.has(id))this.#preloads.set(id,fetch(cueUrls[id]).then(r=>{if(!r.ok)throw Error('Sound unavailable');return r.arrayBuffer();}).catch(()=>null));this.#paint();}
 disconnectedCallback(){if(this.#frame)cancelAnimationFrame(this.#frame);this.#frame=0;this.#riderPath=[];this.#cancel();this.#stopDrive();}
 get value(){return {route:this.#route,step:this.#current,visited:[...this.#path],finished:this.#done};}
 formResetCallback(){this.#reset();}
 #reset(){this.#cancel();this.#stopDrive();this.#setAngle(0);this.#route=null;this.#preview=null;this.#current='request';this.#path=['request'];this.#done=false;this.#emit();}
 #emit(){this.#paint();this.dispatchEvent(new CustomEvent('routechange',{bubbles:true,composed:true,detail:this.value}));}
 #forward(){
   if(this.#done){this.#reset();this.next.focus();return;}
   if(this.#settle&&this.#current!=='junction'){this.#cancel();return;}
   if(this.#current==='review'){this.#done=true;this.#emit();return;}
   let next;if(this.#current==='request')next='junction';
   if(this.#current==='junction'){if(!this.#preview)return;this.#route=this.#preview;this.#preview=null;next=this.#route==='approval'?'approval':'review';}
   if(this.#current==='approval')next='review';
   if(!next)return;this.#current=next;this.#path.push(next);this.#emit();
   if(next==='junction')this.lever.focus({preventScroll:true});
 }
 #back(){if(this.#settle||this.#drag)this.#cancel();if(this.#done){this.#done=false;this.#emit();return;}if(this.#path.length>1)this.#goBack(this.#path.length-2);}
 #goBack(i){
  this.#path=this.#path.slice(0,i+1);this.#current=this.#path.at(-1);this.#done=false;this.#preview=null;if(this.#settle)this.#cancel();
  if(this.#current==='request'||this.#current==='junction'){const old=this.#route;this.#route=null;this.#drive(0,250,()=>{if(old)this.#cue('return');});}
  this.#emit();if(this.#current==='junction')this.lever.focus({preventScroll:true});else this.nodes[this.#current].focus({preventScroll:true});
 }
 #unlock(){if(!this.#sound)return;const A=globalThis.AudioContext??globalThis.webkitAudioContext;if(!A)return;
  try{this.#ctx??=new A();if(this.#ctx.state==='suspended')this.#ctx.resume().catch(()=>{});
   for(const [id,promise] of this.#preloads){if(this.#buffers.has(id))continue;
    this.#buffers.set(id,undefined);promise.then(v=>v?this.#ctx.decodeAudioData(v.slice(0)):null).then(b=>this.#buffers.set(id,b)).catch(()=>{});
   }
  }catch{}
 }
 #cue(key){if(!this.#sound||this.#ctx?.state!=='running')return;
  const data=this.#buffers.get(key);if(!data)return;
  try{const src=this.#ctx.createBufferSource(),g=this.#ctx.createGain();src.buffer=data;g.gain.value=.54;src.connect(g).connect(this.#ctx.destination);src.start();src.onended=()=>{src.disconnect();g.disconnect();};this.dispatchEvent(new CustomEvent('atlasaudio',{detail:{cue:key}}));}catch{}
 }
 #setAngle(v){
  this.#angle=v;this.lever.style.setProperty('--throw',v+'deg');
  const rail=this.root.querySelector('.route-slide'),tip=104.5+13.5*Math.max(-1,Math.min(1,v/30));
  const tongue='M226 91Q252 91 285 '+tip.toFixed(1);
  const link='M170 206H223Q240 206 240 189V136L285 '+tip.toFixed(1);
  for(const e of rail.querySelectorAll('.tongue,.tongue-shadow'))e.setAttribute('d',tongue);
  for(const e of rail.querySelectorAll('.link,.link-hi'))e.setAttribute('d',link);
  rail.dataset.near=Math.abs(v)>=21?(v>0?'approval':'direct'):'';
 }
 #stopDrive(){if(this.#angleFrame)cancelAnimationFrame(this.#angleFrame);this.#angleFrame=0;delete this.lever.dataset.linked;}
 #drive(dest,ms,done){this.#stopDrive();const origin=this.#angle;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||Math.abs(dest-origin)<.18){this.#setAngle(dest);done?.();return;}
  this.lever.dataset.linked='';const start=performance.now();
  const frame=t=>{const u=Math.min(1,(t-start)/ms),s=1-(1-u)**2.45;this.#setAngle(origin+(dest-origin)*s);
   if(u<1)this.#angleFrame=requestAnimationFrame(frame);
   else{this.#angleFrame=0;delete this.lever.dataset.linked;done?.();}
  };this.#angleFrame=requestAnimationFrame(frame);
 }
 #canThrow(){return !this.#done&&(this.#current==='junction'||(this.#route!==null&&this.#path.includes('junction')));}
 #routeAngle(){return this.#route==='approval'?30:this.#route==='direct'?-30:0;}
 #grab(e){if(!this.#canThrow()||!e.isPrimary||e.button!==0||this.#settle||this.#drag)return;
   this.#unlock();this.#stopDrive();this.lever.focus({preventScroll:true});this.#drag={id:e.pointerId,y:e.clientY,from:this.#angle};this.lever.dataset.dragging='';this.lever.setPointerCapture(e.pointerId);
 }
 #move(e){const d=this.#drag;if(!d||e.pointerId!==d.id)return;const v=Math.max(-31,Math.min(31,d.from+(e.clientY-d.y)*1.05));this.#setAngle(v);
   const preview=Math.abs(v)<9?null:v>0?'approval':'direct';if(preview!==this.#preview){this.#preview=preview;this.#paint();}
 }
 #end(e,accept){if(!this.#drag||e.pointerId!==this.#drag.id)return;const d=this.#drag,v=this.#angle;this.#drag=null;delete this.lever.dataset.dragging;
   const kind=v>0?'approval':'direct';
   if(accept&&Math.abs(v)>=21&&Math.abs(e.clientY-d.y)>=16&&kind!==this.#route)this.#commit(kind);else this.#cancel();
 }
 #cancel(){if(this.#settle)clearTimeout(this.#settle);this.#settle=0;const old=this.#drag;this.#drag=null;delete this.lever.dataset.dragging;delete this.mechanism.dataset.action;
  if(old&&this.lever.hasPointerCapture(old.id)){try{this.lever.releasePointerCapture(old.id);}catch{}}
  this.#preview=null;this.#drive(this.#routeAngle(),225);this.#paint();
 }
 #commit(kind){
  if(!this.#canThrow()||this.#settle||this.#drag)return;
  if(kind===this.#route){this.#cancel();return;}
  this.#preview=kind;const target=kind==='approval'?30:-30;this.#drive(target,205);this.#paint();
  const latch=()=>{
   this.#settle=0;if(!this.#canThrow()||this.#preview!==kind)return;
   const previous=this.#route;this.#stopDrive();this.#setAngle(target);this.#lastRoute=kind;
   this.lever.style.setProperty('--rebound',(kind==='approval'?'-2.7':'2.7')+'deg');this.mechanism.style.setProperty('--throw',target+'deg');
   delete this.mechanism.dataset.action;void this.mechanism.offsetWidth;this.mechanism.dataset.action='lock';
   this.#cue(previous?'return':'lock');
   if(previous){
    const dest=kind==='approval'?'approval':'review';
    this.#route=kind;this.#preview=null;this.#current=dest;
    this.#path=['request','junction',dest];this.#done=false;this.#emit();
   }else this.#forward();
   this.lever.focus({preventScroll:true});
  };
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)latch();else this.#settle=setTimeout(latch,205);
 }
 #place(point){this.#point=point;this.rider.style.setProperty('--x',point.x/6.4+'%');this.rider.style.setProperty('--y',point.y/2.7+'%');}
 #moveRider(){
  const to=this.#path,from=this.#riderPath,goal={x:x[this.#current],y:y[this.#current]};
  if(!from.length||matchMedia('(prefers-reduced-motion: reduce)').matches){if(this.#frame)cancelAnimationFrame(this.#frame);this.#frame=0;this.#riderPath=[...to];this.#place(goal);return;}
  if(from.join('/')===to.join('/'))return;
  this.#riderPath=[...to];if(this.#frame)cancelAnimationFrame(this.#frame);
  let p=0;while(p<Math.min(from.length,to.length)&&from[p]===to[p])p++;
  const sequence=[...from.slice(Math.max(0,p-1)).reverse(),...to.slice(p)];
  const edges={'request:junction':'prefix','junction:review':'direct','junction:approval':'approvalA','approval:review':'approvalB'};
  let points=[];for(let i=1;i<sequence.length;i++){const a=sequence[i-1],b=sequence[i],forward=edges[a+':'+b],name=forward||edges[b+':'+a];if(!name)continue;
   const path=this.root.querySelector('.pass.'+name),length=path.getTotalLength();
   for(let k=0;k<=24;k++)points.push(path.getPointAtLength(length*(forward?k:24-k)/24));
  }
  if(!points.length){this.#place(goal);return;}
  let n=0,best=Infinity;points.forEach((point,i)=>{const d=Math.hypot(point.x-this.#point.x,point.y-this.#point.y);if(d<best){n=i;best=d;}});
  points=[this.#point,...points.slice(n),goal];const distances=[0];for(let i=1;i<points.length;i++)distances.push(distances[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y));
  const total=distances.at(-1),duration=Math.min(550,180+total*.72),start=performance.now();let index=1;
  const step=now=>{const t=Math.min(1,(now-start)/duration),d=total*(1-(1-t)**2);while(index<distances.length-1&&distances[index]<d)index++;const f=(d-distances[index-1])/(distances[index]-distances[index-1]||1),a=points[index-1],b=points[index];this.#place(t===1?goal:{x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f});if(t<1)this.#frame=requestAnimationFrame(step);else this.#frame=0;};
  this.#frame=requestAnimationFrame(step);
 }
 #paint(){
  const s=station[this.#current],q=k=>this.root.querySelector(k),selected=this.#preview??this.#route;this.map.dataset.plan=selected??'';this.map.dataset.locked=this.#route??'';this.#moveRider();
  q('.chosen').textContent=this.#done?'Journey complete':selected==='direct'?(this.#preview&&this.#route?'Direct preview':'Direct route'):selected==='approval'?(this.#preview&&this.#route?'Approval preview':'Approval route'):'No route selected';
  q('.foot h3').textContent=this.#done?'Finished':s.title;
  q('.detail').textContent=this.#done?'The example is complete. No request was submitted.':this.#current==='junction'?(selected==='direct'?'The points are moving toward the straight track. Release at the upper stop to lock.':selected==='approval'?'The points are moving toward the branch. Release at the lower stop to lock.':'Throw the lever up for direct access or down for owner approval.'):(this.#route&&!this.#done?s.detail+' Throw the lever the other way to reverse.':s.detail);
  this.routePicks.hidden=!this.#canThrow();
  for(const b of this.routePicks.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.route===this.#route));
  this.lever.setAttribute('aria-disabled',String(!this.#canThrow()));this.lever.tabIndex=this.#canThrow()?0:-1;this.sound.textContent=this.#sound?'Sound on':'Sound off';this.sound.setAttribute('aria-pressed',String(this.#sound));
  this.next.hidden=this.#current==='junction';this.next.disabled=false;this.next.textContent=this.#done?'Reset example':s.next+' →';this.back.disabled=this.#path.length===1&&!this.#done;
  for(const [id,n] of Object.entries(this.nodes)){if(id===this.#current&&!this.#done)n.setAttribute('aria-current','step');else n.removeAttribute('aria-current');n.dataset.done=String(this.#path.includes(id));n.setAttribute('aria-disabled',String(!this.#path.includes(id)));if(id==='approval')n.setAttribute('aria-label',selected==='direct'?'Approval step, skipped':'Approval step');}
  const active={prefix:this.#path.includes('junction'),direct:this.#route==='direct'&&this.#path.includes('review'),approvalA:this.#path.includes('approval'),approvalB:this.#path.includes('approval')&&this.#path.includes('review')};
  for(const [id,on] of Object.entries(active))q('.pass.'+id).classList.toggle('on',!!on);
  this.#internals.setFormValue(JSON.stringify(this.value));
 }
}
if(!customElements.get('atlas-branch-stepper'))customElements.define('atlas-branch-stepper',AtlasBranchStepper);
