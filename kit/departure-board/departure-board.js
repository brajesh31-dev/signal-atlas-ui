const MAX_TIME=1799;
const timeLabel=n=>`${String(Math.floor(n%1440/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
const windowLabel = n => timeLabel(n) + (n >= 1440 ? ' +1 day' : '');
function validate(dataset){
 const seen=new Set();
 return (Array.isArray(dataset)?dataset:[]).slice(0,240).flatMap(raw=>{
  if (!raw || typeof raw.id!=='string' || !raw.id.trim() || seen.has(raw.id)) return [];
  if (!Number.isInteger(raw.minute) || raw.minute<0 || raw.minute>MAX_TIME) return [];
  if (typeof raw.destination!=='string' || !raw.destination.trim()) return [];
  const estimate=Number.isInteger(raw.estimatedMinute)&&raw.estimatedMinute>=0&&raw.estimatedMinute<=MAX_TIME?raw.estimatedMinute:null;
  const status=raw.cancelled?'cancelled':estimate===null?'scheduled':estimate>raw.minute?'delayed':'updated';
  seen.add(raw.id);
  return [{id:raw.id,destination:raw.destination.trim(),line:String(raw.line??'').trim(),platform:String(raw.platform??'').trim(),minute:raw.minute,estimate,status}];
 }).sort((a,b)=>a.minute-b.minute||a.id.localeCompare(b.id));
}
function cell(tag, text, className=''){
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 if(className)node.className=className;
 return node;
}
export class AtlasDepartureBoard extends HTMLElement{
 static observedAttributes=['page-size'];
 #rows=[];#page=0;#sound;#audio;
 constructor(){
  super();const s=this.attachShadow({mode:'open'});
  s.innerHTML=`
<style>
:host{display:block;container-type:inline-size;color:#112752;font:500 .95rem/1.45 Arial,system-ui,sans-serif;--cobalt:#1743c9;--paper:#fcfdff;--steel:#c9d6e8;--ink:#112752;--note:#4b5e7c;--mono:ui-monospace,monospace}
*{box-sizing:border-box}[hidden]{display:none!important}h2,p{margin:0}
.board{background:var(--paper);border:1px solid #91abd2;border-top:.49rem solid var(--cobalt);box-shadow:0 .65rem 1.7rem #263a6215}
header{display:flex;gap:.55rem;align-items:end;justify-content:space-between;padding:1.15rem 1.35rem .95rem;min-height:7.2rem;
 background:linear-gradient(90deg,#f9fcff 0%,#f9fcff 32%,#f9fcffef 49%,#f9fcff15 81%),var(--station-photo) center right/cover,#f9fcff;border-bottom:1px solid var(--steel)}
h2{text-wrap:balance}
.window-strip{display:flex;justify-content:space-between;align-items:center;gap:.5rem;flex-wrap:wrap;padding:.48rem 1.35rem;background:#ecf3fb;border-bottom:1px solid #9ab0d1}
.window-strip>span{color:#1850a4}
.window-label{display:flex;align-items:center;gap:.4rem}
.window{min-height:2.75rem;max-width:100%;padding:.22rem .4rem;color:#112752;background:#fff;border:1px solid #8aa1c5;border-radius:.15rem;font:670 .74rem var(--mono)}
tbody tr{--motion-angle:-78deg}
tbody tr.reverse{--motion-angle:78deg}
tbody .times>span:not(.nextday),tbody .name{background:linear-gradient(#252d36 49%,#101823 49%,#101823 53%,#2c3541 53%);border:1px solid #374351;border-radius:.11rem;box-shadow:0 2px 2px #040b1490;padding:.14rem .25rem}
tbody .name{display:inline-block}
h2{font:780 clamp(1.65rem,6vw,2.8rem)/.98 system-ui;letter-spacing:-.07em;margin:.3rem 0 0}
.label{font:700 .68rem/1.4 var(--mono);text-transform:uppercase;letter-spacing:.10em;color:var(--note)}
.top-actions{display:flex;align-items:center;gap:.4rem}
button{cursor:pointer;color:inherit;font:inherit}
button:disabled{cursor:default;opacity:.46}
.sound{min-height:2.75rem;padding:.34rem .5rem;background:white;border:1px solid var(--steel);border-radius:.22rem;font:700 .66rem var(--mono);white-space:nowrap}
.code{background:var(--cobalt);color:white;font:770 .73rem/1 var(--mono);padding:.42rem .46rem;border-radius:.22rem}
.inset{position:relative;background:var(--board-photo) center/cover,#14243f;color:#eef4ff;border-top:2px solid #42536d;border-bottom:2px solid #314768}
table{width:100%;border-collapse:collapse;table-layout:fixed;text-align:left}
th,td{box-sizing:border-box;text-align:left;padding:.59rem .5rem;vertical-align:middle;overflow-wrap:anywhere}
th:first-child,td:first-child{padding-left:1.3rem}th:last-child,td:last-child{padding-right:1.3rem;text-align:right}
thead{background:#172843f2}thead th{font:730 .65rem/1.25 var(--mono);text-transform:uppercase;letter-spacing:.09em;color:#d1dff4}
.timecol{width:20%}.platformcol{width:17%}
tbody tr{border-top:1px solid #8399ba65}
tbody td{background:#0c1b35b5}.times{font:750 .92rem/1.15 var(--mono);color:#fffddf;font-variant-numeric:tabular-nums}
.times s,.nextday{display:block;font:670 .64rem/1.15 var(--mono);color:#bfcde4;margin-bottom:.14rem}
.expected{color:#ffe17b}.line{display:inline-grid;min-width:1.45rem;place-items:center;margin-right:.35rem;padding:.16rem .24rem;border:1px solid #8bade1;border-radius:.12rem;background:#244686;color:white;font:750 .66rem var(--mono)}
.name{font:730 .95rem/1.25 system-ui}.state{display:block;color:#d5e2f7;font:670 .68rem/1.25 var(--mono);margin-top:.12rem}.state.warn{color:#ffe17b}
tbody tr.flap td>*{display:inline-block;transform-origin:50% 20%;animation:arrive .29s cubic-bezier(.25,.73,.26,1) both;animation-delay:calc(var(--row)*37ms)}
tbody tr.flap .times s,tbody tr.flap .nextday,tbody tr.flap .state{display:block}
@keyframes arrive{0%{transform:perspective(190px) rotateX(var(--motion-angle)) translateY(-.13rem);opacity:0}65%{transform:perspective(190px) rotateX(5deg);opacity:1}100%{transform:none;opacity:1}}
.empty{padding:1rem 1.35rem;background:#10243eab;color:#edf4ff}
footer{display:flex;justify-content:space-between;align-items:center;gap:.5rem;flex-wrap:wrap;padding:.62rem 1.35rem}
nav{display:flex;gap:.28rem}.turn{min-height:2.75rem;min-width:2.75rem;padding:.3rem .54rem;background:#f5f9ff;border:1px solid #9ab0d1;font:700 .77rem system-ui}.turn:hover:enabled{border-color:var(--cobalt)}
:focus-visible{outline:.16rem solid var(--cobalt);outline-offset:.13rem}
@container(max-width:30rem){header,footer,.window-strip{padding-inline:.78rem}header{background-position:center,right 42% center}.code{display:none}th:first-child,td:first-child{padding-left:.63rem}th:last-child,td:last-child{padding-right:.6rem}.timecol{width:24%}.platformcol{width:23%}.name{font-size:.84rem}.line{margin-right:.22rem}}
@media(prefers-reduced-motion:reduce){tbody tr.flap td>*{animation:none!important}}
</style>
<section class="board" aria-labelledby="departures-title">
<header><div><div class="label">Signal Atlas · 04</div><h2 id="departures-title">Departure board</h2></div><div class="top-actions"><button type="button" class="sound" aria-label="Departure board sound" aria-pressed="true">Sound on</button><span class="code" aria-hidden="true">DB</span></div></header>
<div class="window-strip"><span class="label">Timetable / Scheduled time</span><label class="window-label"><span class="label">Jump to</span><select class="window"></select></label></div>
<div class="inset"><table aria-label="Departure schedule"><colgroup><col class="timecol"><col><col class="platformcol"></colgroup><thead><tr><th scope="col">Time</th><th scope="col">Destination</th><th scope="col">Platform</th></tr></thead><tbody></tbody></table><p class="empty" hidden>No departures have been provided.</p></div>
<footer><p class="label range" role="status"></p><nav aria-label="Schedule windows"><button type="button" class="turn prev">← Earlier</button><button type="button" class="turn next">Later →</button></nav></footer>
</section>`;
  this.#sound=s.querySelector('.sound');this.#audio=new Audio(new URL('./flap-turn.wav', import.meta.url).href);this.#audio.preload='auto';this.#audio.volume=.43;
  s.querySelector('.inset').style.setProperty('--board-photo',`url("${new URL('./split-flap-plate.webp', import.meta.url).href}")`);
  s.querySelector('header').style.setProperty('--station-photo',`url("${new URL('./flap-cabinet.webp', import.meta.url).href}")`);
  s.querySelector('.window').addEventListener('change', event=>this.#go(Number(event.target.value)));
  this.#sound.addEventListener('click',()=>{
   const on=this.#sound.getAttribute('aria-pressed')!=='true';
   this.#sound.textContent=on?'Sound on':'Sound off';this.#sound.setAttribute('aria-pressed',String(on));if(!on)this.#audio.pause();
  });
  s.querySelector('.prev').addEventListener('click',()=>this.#move(-1));
  s.querySelector('.next').addEventListener('click',()=>this.#move(1));
 }
 get pageSize(){const n=Number(this.getAttribute('page-size'));return Number.isInteger(n)&&n>=3&&n<=8?n:4;}
 get page(){return this.#page;}
 get #last(){return Math.max(0,Math.ceil(this.#rows.length/this.pageSize)-1);}
 get #visible(){return this.#rows.slice(this.#page*this.pageSize,(this.#page+1)*this.pageSize);}
 connectedCallback(){this.#populateWindows();this.#paint(0);}
 attributeChangedCallback(){this.#page=Math.min(this.#page,this.#last);this.#populateWindows();this.#paint(0);}
 set departures(rows){this.#rows=validate(rows);this.#page=0;this.#populateWindows();this.#paint(0);}
 #populateWindows(){
  const windows=this.shadowRoot.querySelector('.window');
  windows.replaceChildren();
  for(let i=0;i<=this.#last;i++){
   const first=this.#rows[i*this.pageSize], last=this.#rows[Math.min(this.#rows.length-1,(i+1)*this.pageSize-1)];
   const label=!first?'No departures':`${windowLabel(first.minute)} – ${windowLabel(last.minute)} · ${i+1}/${this.#last+1}`;
   windows.add(new Option(label,String(i)));
  }
  windows.disabled=this.#last===0;
 }
 #move(delta){this.#go(this.#page+delta);}
 #go(target){
  const old=this.#page;
  if(!Number.isInteger(target))return;
  const page=Math.min(this.#last,Math.max(0,target));
  const delta=page-old;

  if(old===page)return;
  const focused=this.shadowRoot.activeElement;
  this.#page=page;this.#paint(delta);
  if(focused?.disabled){
   this.shadowRoot.querySelector(delta>0?'.prev':'.next').focus({preventScroll:true});
  }
  if(this.#sound.getAttribute('aria-pressed')==='true'){
   this.#audio.currentTime=0;this.#audio.play().catch(()=>{});
  }
  this.dispatchEvent(new CustomEvent('departurepagechange',{detail:{page:page+1,previous:old+1,total:this.#last+1,visible:this.#visible.map(r=>r.id)},bubbles:true,composed:true}));
 }
 #paint(direction){
  const s=this.shadowRoot, body=s.querySelector('tbody'), rows=this.#visible;
  body.replaceChildren();
  s.querySelector('.window').value=String(this.#page);
  s.querySelector('table').hidden=!rows.length;s.querySelector('.empty').hidden=!!rows.length;
  s.querySelector('.range').textContent=rows.length?`${this.#page*this.pageSize+1}–${this.#page*this.pageSize+rows.length} of ${this.#rows.length} departures`:'No scheduled departures';
  s.querySelector('.prev').disabled=this.#page===0;s.querySelector('.next').disabled=this.#page===this.#last;
  rows.forEach((r,index)=>{
   const row=cell('tr','',direction<0?'flap reverse':direction>0?'flap':'');row.style.setProperty('--row',String(index));
   const time=cell('td','','times'), valid=r.status!=='cancelled'&&r.estimate!==null&&r.estimate!==r.minute;
   if(valid){const original=cell('s',timeLabel(r.minute));original.setAttribute('aria-label',`Scheduled ${timeLabel(r.minute)}${r.minute>=1440?' next day':''}`);time.append(original);}
   const when=valid?r.estimate:r.minute;
   const shown=cell('span',timeLabel(when),valid?'expected':'');
   shown.setAttribute('aria-label',`${valid?'Estimated':'Scheduled'} ${timeLabel(when)}`);
   time.append(shown);if(when>=1440)time.append(cell('span','Next day','nextday'));
   const destination=cell('td');if(r.line)destination.append(cell('span',r.line,'line'));
   destination.append(cell('span',r.destination,'name'));
   if(r.status==='cancelled')destination.append(cell('span','Cancelled','state warn'));
   if(r.status==='delayed')destination.append(cell('span',`+${r.estimate-r.minute} min expected`,'state warn'));
   if(r.status==='updated')destination.append(cell('span','Updated time','state'));
   row.append(time,destination,cell('td',r.status==='cancelled'?'—':r.platform||'TBA','times'));body.append(row);
  });
 }
}
if(!customElements.get('atlas-departure-board'))customElements.define('atlas-departure-board',AtlasDepartureBoard);
