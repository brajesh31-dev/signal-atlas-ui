const rail = new URL('./works-date-rail.webp', import.meta.url).href;
const dateFmt=new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'UTC'});
const monthFmt=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
const txt=v=>typeof v==='string'?v.trim():'';
const exact=v=>{
 if(typeof v!=='string'||!/^20\d\d-\d\d-\d\d$/.test(v))return '';
 const t=Date.parse(v+'T00:00:00Z');
 return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===v?v:'';
};
const date=v=>new Date(v+'T00:00:00Z');
const iso=d=>d.toISOString().slice(0,10);
const move=(d,m)=>iso(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+m,1)));
const pad=v=>String(v).padStart(2,'0');
const css=`
:host{display:block;color:#173258;font:500 .91rem/1.44 system-ui}
*{box-sizing:border-box}button{font:inherit;color:inherit}
.panel{border:1px solid #92a9cd;border-radius:.57rem;overflow:hidden;background:#f8fbff}
header{display:flex;justify-content:space-between;align-items:center;padding:.68rem .85rem;gap:.5rem;background:#153b76;color:white}
header span{font:730 .69rem ui-monospace,monospace;text-align:right;overflow-wrap:anywhere}
.rail{height:5.4rem;background:#e7eff9;overflow:hidden}.rail img{height:100%;width:100%;object-fit:cover;object-position:center 50%}
.inner{padding:.64rem .8rem}.toolbar{display:flex;justify-content:space-between;align-items:center;gap:.45rem}
.toolbar button{width:2.75rem;height:2.65rem;font-size:1.16rem}
button{background:#fff;border:1px solid #89a2ca;border-radius:.25rem;cursor:pointer}button:disabled{opacity:.53;cursor:default}
button:focus-visible{outline:2px solid #1d5ba6;outline-offset:2px}
.week,.days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:.22rem}
.week{margin:.42rem 0 .19rem;text-align:center;color:#3f5a80;font-size:.68rem}
.days button{position:relative;min-height:2.7rem;font-size:.82rem;padding:.1rem .02rem}
.days button[data-work]{background:#fff4d5;border-color:#b9a05f}
.days button[data-work]::after{content:"";width:.28rem;height:.28rem;border-radius:50%;position:absolute;bottom:.21rem;left:calc(50% - .14rem);background:#876016}
.days button[aria-pressed=true]{outline:1px solid #22548e;box-shadow:inset 0 -3px #22548e}
.days button[aria-pressed=true]:focus-visible{outline:2px solid #1d5ba6}
.notice{font-size:.78rem;margin:.5rem 0 0;color:#38577d}
.entries{margin:.3rem 0 0;padding:0;list-style:none}
.entries li{border:1px solid #9eb3d2;border-left:4px solid #d1a843;background:white;padding:.39rem .52rem;margin-top:.32rem;overflow-wrap:anywhere}
.entries strong,.entries small{display:block}.entries small{color:#3b577e}
@keyframes flag{from{transform:translateY(-.22rem);opacity:.7}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:no-preference){.entries li{animation:flag .24s ease-out both}}
`;
class AtlasTrackWorkCalendar extends HTMLElement{
 #root=this.attachShadow({mode:'open'});#work=[];#from='';#to='';#month='';#day='';#line='';#days;#prev;#next;#status;#entries;#heading;#name;
 connectedCallback(){
  if(this.#days)return;
  this.#root.innerHTML=`<style>${css}</style><section class="panel" aria-label="Track work calendar">
  <header><strong>Track work calendar</strong><span></span></header>
  <div class="rail"><img src="${rail}" alt=""></div><div class="inner">
  <div class="toolbar"><button type="button" aria-label="Previous month">‹</button><strong role="status" class="month"></strong><button type="button" aria-label="Next month">›</button></div>
  <div class="week" aria-hidden="true"><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span><span>Su</span></div>
  <div class="days" role="group" aria-label="Dates in month"></div><p class="notice" role="status"></p><ul class="entries" aria-label="Reported works"></ul></div></section>`;
  const q=s=>this.#root.querySelector(s);this.#days=q('.days');this.#prev=q('.toolbar button:first-child');this.#next=q('.toolbar button:last-child');this.#status=q('.notice');this.#entries=q('.entries');this.#heading=q('.month');this.#name=q('header span');
  this.#prev.addEventListener('click',()=>this.#shift(-1));this.#next.addEventListener('click',()=>this.#shift(1));
  this.#days.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||b.disabled||b.dataset.day===this.#day)return;
    this.#day=b.dataset.day;this.#selection();
  });this.#render();
 }
 set schedule(input){
  this.#line=txt(input?.line);const from=exact(input?.from),to=exact(input?.to);this.#from=from&&to&&from<=to?from:'';this.#to=this.#from?to:'';
  const active=exact(input?.selected);this.#day=active>=this.#from&&active<=this.#to?active:this.#from;
  this.#month=this.#day?this.#day.slice(0,7)+'-01':'';
  this.#work=[];
  for(const raw of Array.isArray(input?.works)?input.works:[]){
   const from=exact(raw?.from),to=exact(raw?.to),name=txt(raw?.label);
   if(from&&to&&from<=to&&name)this.#work.push({from,to,name,note:txt(raw?.note)});
  }
  if(this.#days)this.#render();
 }
 #shift(n){
  if(!this.#month)return;
  const month=move(date(this.#month),n);
  if(month.slice(0,7)<this.#from.slice(0,7)||month.slice(0,7)>this.#to.slice(0,7))return;
  const wasFocused=n<0?this.#root.activeElement===this.#prev:this.#root.activeElement===this.#next;
  this.#month=month;this.#day=month<this.#from?this.#from:month;this.#render();
  if(wasFocused&&(n<0?this.#prev.disabled:this.#next.disabled))this.#days.querySelector('[aria-pressed=true]')?.focus();
 }
 #coverage(day){return this.#work.filter(w=>day>=w.from&&day<=w.to);}
 #render(){
  this.#name.textContent=this.#line||'LINE NOT SUPPLIED';
  this.#days.replaceChildren();
  this.#prev.disabled=!this.#month||this.#month.slice(0,7)<=this.#from.slice(0,7);
  this.#next.disabled=!this.#month||this.#month.slice(0,7)>=this.#to.slice(0,7);
  this.#heading.textContent=this.#month?monthFmt.format(date(this.#month)):'No calendar range supplied';
  if(this.#month){
    const d=date(this.#month),count=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
    for(let i=0;i<(d.getUTCDay()+6)%7;i++){const blank=document.createElement('span');blank.setAttribute('aria-hidden','true');this.#days.append(blank);}
    for(let i=1;i<=count;i++){
      const key=this.#month.slice(0,7)+'-'+pad(i),b=document.createElement('button');
      b.type='button';b.dataset.day=key;b.textContent=String(i);b.disabled=key<this.#from||key>this.#to;
      const count=b.disabled?0:this.#coverage(key).length;b.toggleAttribute('data-work',count>0);
      b.setAttribute('aria-label',dateFmt.format(date(key))+(count?', reported works':''));
      this.#days.append(b);
    }
  }
  this.#selection();
 }
 #selection(){
  for(const b of this.#days.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.day===this.#day));
  const rows=this.#day?this.#coverage(this.#day):[];
  this.#status.textContent=!this.#day?'No reported date range.':dateFmt.format(date(this.#day))+(rows.length
   ?' · '+rows.length+' reported work '+(rows.length===1?'entry':'entries'):': no work listed for this date.');
  this.#entries.replaceChildren(...rows.map(w=>{
    const li=document.createElement('li'),name=document.createElement('strong'),period=document.createElement('small');
    name.textContent=w.name;period.textContent=dateFmt.format(date(w.from))+' to '+dateFmt.format(date(w.to));
    li.append(name,period);if(w.note){const note=document.createElement('small');note.textContent=w.note;li.append(note);}return li;
  }));
 }
}
if(!customElements.get('atlas-track-work-calendar'))customElements.define('atlas-track-work-calendar',AtlasTrackWorkCalendar);
