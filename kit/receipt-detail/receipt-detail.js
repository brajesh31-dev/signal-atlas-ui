const binderArt = new URL('./receipt-binder.webp', import.meta.url).href;
const clean=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
const timeFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',year:'numeric',month:'short',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export class AtlasReceiptDetail extends HTMLElement {
  #records=[];
  #index=0;
  #bits;
  constructor(){
    super();
    const root=this.attachShadow({mode:'open'});
    root.innerHTML=`<style>
    :host{display:block;container-type:inline-size;color:#192f55;font:500 1rem/1.4 system-ui}
    *{box-sizing:border-box}h2,p,dl,dd{margin:0}[hidden]{display:none!important}
    .desk{position:relative;isolation:isolate;background:#234879;border:1px solid #829dc4;padding:clamp(.65rem,4cqi,1.65rem)}
    .photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1}
    .folder{max-width:32rem;margin:clamp(.55rem,4cqi,1.4rem) auto 0;border:1px solid #829abe;background:#f8fafc;
      padding:clamp(.65rem,3.25cqi,1.12rem);box-shadow:0 .55rem 1.3rem #10284694}
    .plate{font:740 .65rem/1.35 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;color:#385981}
    h2{font-size:clamp(1.25rem,5cqi,2rem);letter-spacing:-.048em;line-height:1.05;margin:.2rem 0 .54rem}
    nav{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:.28rem;margin-bottom:.45rem}
    button{min-height:44px;min-width:44px;padding:.25rem .48rem;color:#163965;background:#e9f1fc;border:1px solid #89a2c7;font:740 .73rem system-ui;cursor:pointer}
    button:disabled{background:#f2f2f2;color:#556178;cursor:default}
    button:focus-visible,summary:focus-visible{outline:2px solid #2355a0;outline-offset:2px}
    .position{text-align:center;font-size:.75rem;color:#35537d}
    details{background:#fffbef;border:1px solid #9fb0c8;border-top:3px solid #325c99}
    summary{min-height:46px;padding:.47rem .52rem;cursor:pointer;color:#183966;overflow-wrap:anywhere;font-size:.85rem;font-weight:750}
    .fold{padding:.48rem .56rem;border-top:1px dashed #879cbc}
    dl{display:grid;gap:.32rem}
    .pair{display:grid;grid-template-columns:minmax(5.3rem,.63fr) minmax(0,1.37fr);gap:.45rem;font-size:.75rem}
    dt{font-weight:720}dd{font-family:ui-monospace,monospace;overflow-wrap:anywhere}
    .empty,.closing{color:#425b7f;font-size:.74rem}.closing{margin-top:.45rem}
    details[open] .fold{animation:open .24s ease-out both}
    @keyframes open{from{opacity:.62;transform:translateY(-4px)}to{opacity:1;transform:none}}
    @media(prefers-reduced-motion:reduce){details[open] .fold{animation:none}}
    </style><div class="desk"><img class="photo" alt="" aria-hidden="true"><div class="folder">
    <p class="plate">Proof of purchase · supplied records</p><h2>Receipt detail</h2>
    <nav aria-label="Receipt navigation"><button type="button" class="prev">Previous</button>
      <p class="position" role="status"></p><button type="button" class="next">Next</button></nav>
    <p class="empty" hidden>No valid receipt records supplied.</p>
    <details><summary></summary><div class="fold"><dl>
      <div class="pair"><dt>Receipt reference</dt><dd class="reference"></dd></div>
      <div class="pair"><dt>Merchant</dt><dd class="merchant"></dd></div>
      <div class="pair"><dt>Recorded at</dt><dd class="time"></dd></div>
      <div class="pair"><dt>Recorded amount</dt><dd class="amount"></dd></div>
    </dl></div></details>
    <p class="closing">Reference view only. No new payment is made.</p></div></div>`;
    const find=s=>root.querySelector(s);
    this.#bits={nav:find('nav'),previous:find('.prev'),next:find('.next'),position:find('.position'),
      empty:find('.empty'),details:find('details'),summary:find('summary'),reference:find('.reference'),
      merchant:find('.merchant'),time:find('.time'),amount:find('.amount')};
    find('img').src=binderArt;
    this.#bits.previous.addEventListener('click',()=>this.#move(-1));
    this.#bits.next.addEventListener('click',()=>this.#move(1));
    this.#render();
  }
  set receipts(value){
    const seen=new Set();
    this.#records=(Array.isArray(value)?value.slice(0,30):[]).flatMap(record=>{
      const reference=record?.reference, label=clean(record?.label,90),merchant=clean(record?.merchant,80);
      const {issuedAt,minor,currency}=record||{};
      if(typeof reference!=='string'||!/^[-A-Za-z0-9_]{1,48}$/.test(reference)||seen.has(reference)||
        !label||!merchant||!Number.isSafeInteger(issuedAt)||Math.abs(issuedAt)>8.64e15||
        !Number.isSafeInteger(minor)||minor<0||minor>100_000_000||
        typeof currency!=='string'||!/^[A-Z]{3}$/.test(currency))return [];
      seen.add(reference);
      const format=new Intl.NumberFormat('en-US',{style:'currency',currency,currencyDisplay:'code'});
      return [{reference,label,merchant,issuedAt,amount:format.format(minor/10**format.resolvedOptions().maximumFractionDigits).replace(/\u00a0/g,' ')}];
    });
    this.#index=0;this.#render();
  }
  #move(delta){
    const next=this.#index+delta;
    if(next<0||next>=this.#records.length)return;
    const activator=delta<0?this.#bits.previous:this.#bits.next;
    const focused=this.shadowRoot.activeElement===activator;
    this.#index=next;this.#render();
    if(focused&&activator.disabled)this.#bits.summary.focus();
  }
  #render(){
    const {nav,previous,next,position,empty,details,summary,reference,merchant,time,amount}=this.#bits;
    const item=this.#records[this.#index];
    details.open=false;details.hidden=!item;empty.hidden=!!item;nav.hidden=!item;
    if(!item){for(const node of [summary,reference,merchant,time,amount,position])node.textContent='';return;}
    previous.disabled=this.#index===0;next.disabled=this.#index===this.#records.length-1;
    position.textContent=`Receipt ${this.#index+1} of ${this.#records.length}`;
    summary.textContent=item.label;
    reference.textContent=item.reference;
    merchant.textContent=item.merchant;
    time.textContent=timeFormat.format(item.issuedAt)+' UTC';
    amount.textContent=item.amount;
  }
}
if(!customElements.get('atlas-receipt-detail'))customElements.define('atlas-receipt-detail',AtlasReceiptDetail);
