const paper = new URL('./ticket-stock.webp', import.meta.url).href;
const count = x => Number.isSafeInteger(x)&&x>0?x:0;
export class AtlasTicketQuantity extends HTMLElement{
 static formAssociated=true;
 #internals=this.attachInternals();
 #root=this.attachShadow({mode:'open'});
 #groups=[];
 #counts=new Map();
 #limit=6;
 #disabled=false;
 constructor(){
   super();
   this.#root.innerHTML=`<style>
   :host{display:block;color:#162d51;font:500 .91rem/1.4 system-ui}
   *{box-sizing:border-box}section{overflow:hidden;border:1px solid #a1b6d5;border-radius:4px;background:#fcfdff}
   header{background:#e7effb;display:grid;grid-template-columns:minmax(0,1fr) 8rem;align-items:center;border-bottom:1px solid #b4c7e3;padding:.63rem .75rem}
   h2{font-size:clamp(1.55rem,5vw,2.08rem);letter-spacing:-.056em;line-height:1.05;margin:0 0 .23rem}
   output{display:block;font-weight:650;color:#294d7e;font-size:.8rem}
   .stamp{position:relative;isolation:isolate;width:7.5rem;min-height:4.45rem;justify-self:end;display:grid;place-items:center}
   img{display:block;position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;z-index:-1;border-radius:3px}
   .paper-stack{position:relative;isolation:isolate;min-width:3.4rem;text-align:center;line-height:1;color:#17375f;font:800 1.2rem/1.2 ui-monospace,monospace;background:#faf6e6;box-shadow:0 2px 0 #b0a384;padding:.3rem .38rem;border-radius:2px;overflow-wrap:anywhere}
   .paper-stack::before,.paper-stack::after{content:"";position:absolute;inset:0;border-radius:2px;background:#dbcfaa;z-index:-1;transform:translate(0);transition:transform .18s,opacity .18s;opacity:0}
   .paper-stack[data-stack="2"]::before,.paper-stack[data-stack="3"]::before{transform:translate(.2rem,-.18rem) rotate(5deg);opacity:1}
   .paper-stack[data-stack="3"]::after{transform:translate(-.16rem,.17rem) rotate(-6deg);opacity:1;background:#f0d573}
   .rows{display:grid;padding:.2rem .67rem .63rem}
   .row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.3rem .5rem;align-items:center;padding:.51rem 0;border-bottom:1px solid #cfddf0}
   .row:last-child{border-bottom:none}
   .category{display:block;font-size:.92rem;overflow-wrap:anywhere}.cap{display:block;font-size:.7rem;color:#3d5a83}
   .controls{display:grid;grid-template-columns:44px minmax(2.05rem,auto) 44px;align-items:center;text-align:center}
   .number{padding:.1rem;font:760 .88rem/1.3 ui-monospace,monospace}
   button{background:#e7f0ff;border:1px solid #8da7cb;border-radius:3px;color:#153970;cursor:pointer;font:740 1.06rem/1.2 system-ui;min-height:44px}
   button:disabled{background:#f1f5fa;color:#586c86;cursor:not-allowed;border-color:#c2cfe0}
   button:focus-visible{outline:2px solid #145299;outline-offset:2px}
   .hint{margin:0;padding:.48rem .73rem .53rem;border-top:1px solid #c4d4e9;color:#345782;background:#edf3fc;font-size:.75rem}
   @media(max-width:27rem){header{grid-template-columns:minmax(0,1fr) 5rem;padding-inline:.58rem}.stamp{width:5rem}.rows{padding-inline:.58rem}.row{gap:.28rem}}
   @media(prefers-reduced-motion:reduce){.paper-stack::before,.paper-stack::after{transition:none}}
   </style>
   <section aria-label="Ticket quantities"><header><div><h2>Ticket quantity</h2><output aria-live="polite"></output></div>
   <div class="stamp" aria-hidden="true"><img src="${paper}" alt="" width="780" height="520"><div class="paper-stack" data-stack="0">0</div></div></header>
   <div class="rows"></div><p class="hint">Choose quantities only. No tickets are issued.</p></section>`;
   let rows=this.#root.querySelector('.rows');
   rows.addEventListener('click',e=>{
     const b=e.target.closest('button[data-id]');
     if(!b||b.disabled)return;
     const item=this.#groups.find(g=>g.id===b.dataset.id);
     if(!item)return;
     const old=this.value,n=this.#counts.get(item.id)??0,delta=b.dataset.op==='add'?1:-1;
     if(n+delta<0||n+delta>item.max||this.#total()+delta>this.#limit)return;
     this.#counts.set(item.id,n+delta);
     this.#render();
     const replaced=[...rows.querySelectorAll('button')].filter(o=>o.dataset.id===item.id);
     (replaced.find(o=>o.dataset.op===b.dataset.op&&!o.disabled)??replaced.find(o=>!o.disabled))?.focus();
     this.dispatchEvent(new CustomEvent('change',{bubbles:true,composed:true,detail:{value:this.value,previous:old,total:this.#total()}}));
   });
 }
 connectedCallback(){this.#render();}
 #total(){return [...this.#counts.values()].reduce((sum,item)=>sum+item,0);}
 get value(){return Object.fromEntries(this.#counts);}
 set value(values){
   let left=this.#limit;
   this.#counts=new Map(this.#groups.map(c=>{
     const n=Math.min(c.max,left,count(Object.hasOwn(values??{},c.id)?values[c.id]:0));
     left-=n;
     return [c.id,n];
   }));
   this.#render();
 }
 set categories(items){
   const first=this.#groups.length===0,seen=new Set(),old=this.value;
   this.#groups=(Array.isArray(items)?items:[]).flatMap(c=>{
     if(typeof c?.id!=='string'||!c.id.trim()||seen.has(c.id)||typeof c.name!=='string'||!c.name.trim()||!Number.isSafeInteger(c.max)||c.max<0)return [];
     seen.add(c.id);
     return [{id:c.id,name:c.name,max:c.max,initial:count(c.initial)}];
   });
   if(first)this.formResetCallback();else this.value=old;
 }
 set capacity(n){this.#limit=count(n);this.value=this.value;}
 get capacity(){return this.#limit;}
 formResetCallback(){this.value=Object.fromEntries(this.#groups.map(c=>[c.id,c.initial]));}
 formDisabledCallback(disabled){this.#disabled=disabled;this.#render();}
 formStateRestoreCallback(value){try{this.value=JSON.parse(value);}catch{this.value=null;}}
 #render(){
   const total=this.#total(),atCap=total>=this.#limit, select=s=>this.#root.querySelector(s);
   const summary=this.#groups.length?`${total} of ${this.#limit} tickets selected${atCap?' · limit reached':''}`:'No ticket categories reported.';
   select('output').textContent=summary;select('.paper-stack').textContent=String(total);select('.paper-stack').dataset.stack=String(Math.min(total,3));
   const rows=this.#groups.map(c=>{
     const row=document.createElement('div'),text=document.createElement('div'),name=document.createElement('strong'),cap=document.createElement('small'),ctrl=document.createElement('div'),n=document.createElement('span');
     row.className='row';name.className='category';name.textContent=c.name;cap.className='cap';cap.textContent=`Up to ${c.max} in this category`;
     text.append(name,cap);ctrl.className='controls';ctrl.setAttribute('role','group');ctrl.setAttribute('aria-label',c.name);
     n.className='number';const selected=this.#counts.get(c.id)??0;n.textContent=String(selected);n.setAttribute('aria-label',`${selected} selected`);
     const button=(op,disabled)=>{
       const b=document.createElement('button');b.type='button';b.dataset.id=c.id;b.dataset.op=op;b.disabled=this.#disabled||disabled;
       b.setAttribute('aria-label',`${op==='add'?'Add':'Remove'} ${c.name}`);b.textContent=op==='add'?'+':'−';return b;
     };
     ctrl.append(button('remove',selected===0),n,button('add',atCap||selected>=c.max));row.append(text,ctrl);return row;
   });
   select('.rows').replaceChildren(...rows);
   this.#internals.setFormValue(!this.#disabled&&total>0?JSON.stringify(this.value):null);
 }
}
if(!customElements.get('atlas-ticket-quantity'))customElements.define('atlas-ticket-quantity',AtlasTicketQuantity);
