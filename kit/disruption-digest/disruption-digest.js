const rail = new URL('./incident-clips.webp', import.meta.url).href;
const idFormat=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const statusNames=new Map([['disrupted','Disruption'],['alternative','Alternative route'],['restored','Service restored']]);
const format=new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'});
const str=(v)=>typeof v==='string'?v.trim():'';
const css=`
:host{display:block;color:#1b3258;font:500 .94rem/1.45 system-ui}
*{box-sizing:border-box}button,select{font:inherit;color:inherit}
.panel{background:#f8fbff;border:1px solid #a4b3d0;border-radius:.65rem;overflow:hidden}
.head{padding:.8rem 1rem;display:flex;justify-content:space-between;gap:.6rem;background:#1c437f;color:white;align-items:baseline}
.head span{font:720 .67rem ui-monospace,monospace;text-align:right}
.grid{padding:.8rem 1rem;display:grid;grid-template-columns:10rem minmax(0,1fr);gap:.85rem;align-items:start}
.plate{margin:0}.plate img{display:block;width:100%;min-height:8rem;aspect-ratio:1;object-fit:cover;border:1px solid #acbad0;border-radius:.4rem}
.selector{display:grid;gap:.23rem;margin-bottom:.63rem;font-size:.79rem;font-weight:720}
select{width:100%;min-height:2.65rem;min-width:0;border:1px solid #7992bc;border-radius:.32rem;background:#fdfdff;padding:.4rem .52rem}
.chronology{display:grid;gap:.35rem;margin:0 0 .5rem;padding:0;list-style:none}
.chronology button{width:100%;text-align:left;min-height:2.65rem;cursor:pointer;color:inherit;background:#eaf0fa;border:1px solid #a1b4d4;border-radius:.33rem;padding:.36rem .5rem;overflow-wrap:anywhere}
.chronology button[aria-pressed=true]{box-shadow:inset 4px 0 #24539b;background:#e0ebfc;border-color:#5476ad}
.chronology time{color:#375378;font-size:.74rem;display:block}
.record{padding:.7rem .76rem;margin:.48rem 0;min-height:4.9rem;background:#fff9e8;border:1px solid #beb18b;border-left:4px solid #d2ad38;overflow-wrap:anywhere}
.record strong{display:block}.record p{margin:.18rem 0 0;font-size:.86rem}.chronology:empty{display:none}
:where(button,select):focus-visible{outline:2px solid #1b5ba5;outline-offset:2px}
@keyframes pull{from{transform:translateX(-.38rem);opacity:.65}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:no-preference){.record.pull{animation:pull .23s cubic-bezier(.21,.72,.36,1) both}}
@media(max-width:520px){.grid{grid-template-columns:minmax(0,1fr);gap:.55rem}.plate img{min-height:0;aspect-ratio:4;object-position:54% 45%}}
`;
class AtlasDisruptionDigest extends HTMLElement{
  #root=this.attachShadow({mode:'open'});#lines=new Map();#rows=[];#active='';#select;#timeline;#record;#status;#body;
  connectedCallback(){
    if(this.#select)return;
    this.#root.innerHTML=`<style>${css}</style><section class="panel" aria-label="Disruption digest">
      <div class="head"><strong>Disruption digest</strong><span>CONFIRMED UPDATES</span></div>
      <div class="grid"><figure class="plate"><img src="${rail}" alt=""></figure><div>
      <label class="selector">Show updates for line<select></select></label>
      <ol class="chronology" aria-label="Confirmed incident updates"></ol>
      <div class="record" role="status"><strong></strong><p></p></div>
      </div></div>
    </section>`;
    this.#select=this.#root.querySelector('select');this.#timeline=this.#root.querySelector('.chronology');
    this.#record=this.#root.querySelector('.record');this.#status=this.#record.querySelector('strong');this.#body=this.#record.querySelector('p');
    this.#select.addEventListener('change',()=>{this.#active='';this.#render();});
    this.#timeline.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b||b.dataset.id===this.#active)return;
      const row=this.#matched().find(r=>r.id===b.dataset.id);if(!row)return;
      this.#active=row.id;
      for(const button of this.#timeline.querySelectorAll('button'))button.setAttribute('aria-pressed',String(b===button));
      this.#show(row,true);
    });
    this.#options();this.#render();
  }
  set digest(payload){
    const clean=new Map(),ids=new Set(),entries=[];
    for(const r of Array.isArray(payload?.lines)?payload.lines:[]){
      const id=str(r?.id),label=str(r?.label);if(idFormat.test(id)&&label&&!clean.has(id))clean.set(id,label);
    }
    for(const r of Array.isArray(payload?.updates)?payload.updates:[]){
      const id=str(r?.id),line=str(r?.line),text=str(r?.message),at=str(r?.time),state=str(r?.status);
      if(r?.confirmed!==true||!idFormat.test(id)||ids.has(id)||!clean.has(line)||!text||!statusNames.has(state)||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(at))continue;
      const t=Date.parse(at);
      if(!Number.isFinite(t)||new Date(t).toISOString().replace('.000Z','Z')!==at)continue;
      ids.add(id);entries.push({id,line,text,at,t,state});
    }
    this.#lines=clean;this.#rows=entries.sort((a,b)=>b.t-a.t);
    if(this.#select){this.#options();this.#render();}
  }
  #options(){
    const previous=this.#select.value;
    this.#select.replaceChildren(...[...this.#lines].map(([id,label])=>new Option(label,id)));
    if(this.#lines.has(previous))this.#select.value=previous;
    if(!this.#lines.size)this.#select.add(new Option('No lines supplied',''));
    this.#select.disabled=!this.#lines.size;
  }
  #matched(){return this.#rows.filter(r=>r.line===this.#select.value)}
  #render(){
    const selected=this.#root.activeElement?.dataset.id;
    const visible=this.#matched();const row=visible.find(r=>r.id===this.#active)??visible[0];
    this.#active=row?.id??'';this.#timeline.replaceChildren();
    for(const item of visible){
      const li=document.createElement('li'),button=document.createElement('button'),time=document.createElement('time'),text=document.createElement('strong');
      button.type='button';button.dataset.id=item.id;button.setAttribute('aria-pressed',String(item.id===this.#active));
      time.dateTime=item.at;time.textContent=format.format(item.t)+' UTC';text.textContent=statusNames.get(item.state);
      button.append(text,time);li.append(button);this.#timeline.append(li);
    }
    if(selected){
      ([...this.#timeline.querySelectorAll('button')].find(b=>b.dataset.id===selected)??this.#select).focus();
    }
    this.#show(row,false);
  }
  #show(row,motion){
    this.#record.classList.remove('pull');
    if(!row){this.#status.textContent='No confirmed updates';this.#body.textContent='Current service status is not supplied.';return;}
    this.#status.textContent=statusNames.get(row.state);this.#body.textContent=row.text;
    if(motion){void this.#record.offsetWidth;this.#record.classList.add('pull');}
  }
}
if(!customElements.get('atlas-disruption-digest'))customElements.define('atlas-disruption-digest',AtlasDisruptionDigest);
