const counterArt = new URL('./returns-counter.webp', import.meta.url).href;
const below = (value,max) => Number.isSafeInteger(value) && value>=0 && value<=max;
const safeText = value => typeof value==='string' ? value.trim().slice(0,100) : '';
export class AtlasRefundEstimator extends HTMLElement {
  #quote=null;
  #checks=[];
  #bits;
  constructor(){
    super();
    const root=this.attachShadow({mode:'open'});
    root.innerHTML=`<style>
    :host{display:block;container-type:inline-size;font:500 1rem/1.4 system-ui;color:#142c54}
    *{box-sizing:border-box}h2,p,dl,dd{margin:0}[hidden]{display:none!important}
    .counter{position:relative;isolation:isolate;padding:clamp(.6rem,4cqi,1.7rem);background:#315680;border:1px solid #87a1c7}
    .art{inset:0;position:absolute;width:100%;height:100%;object-fit:cover;z-index:-1}
    .sheet{max-width:33rem;margin:clamp(1rem,8cqi,2.8rem) auto 0;background:#fffaf0;
      border:1px solid #96a6bd;padding:clamp(.68rem,3.6cqi,1.25rem);box-shadow:0 .65rem 1.25rem #0a1d455c}
    .index{font:750 .65rem/1.35 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.13em;color:#335482}
    h2{font-size:clamp(1.25rem,5cqi,2.15rem);letter-spacing:-.055em;line-height:1.05;margin:.24rem 0 .55rem}
    fieldset{min-width:0;border:0;padding:0;margin:0}legend{font-weight:750;font-size:.82rem;margin:0 0 .28rem}
    .slip{display:grid;grid-template-columns:1.1rem minmax(0,1fr) auto;align-items:center;gap:.5rem;min-height:45px;
      padding:.35rem .4rem;background:#f7f4ea;border:1px solid #a4b6ce;border-left:3px dashed #6d8bac;margin:.25rem 0;cursor:pointer}
    .slip:has(:checked){background:#e8f0fc;border-left-style:solid;border-left-color:#285aaa}
    .slip:has(:disabled){background:#eeedf0;color:#405574;cursor:default}
    .slip input{margin:0;accent-color:#2455a4}.slip input:focus-visible{outline:2px solid #154898;outline-offset:2px}
    .ticket{font-size:.81rem;font-weight:725;overflow-wrap:anywhere}.blocked{display:block;color:#445a78;font-weight:500;font-size:.7rem}
    .amount{white-space:nowrap;font:690 .77rem ui-monospace,monospace}
    dl{display:grid;gap:.18rem;margin:.57rem 0}.line{display:flex;justify-content:space-between;gap:.5rem;
      border-bottom:1px solid #c7cfd8;padding:.18rem 0;font-size:.75rem}
    .line dd{white-space:nowrap;font-family:ui-monospace,monospace}
    .copy{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:.42rem .6rem;padding:.52rem;
      background:#fff0c7;border-top:2px dashed #496898}
    .copy strong{font:750 clamp(.95rem,4.5cqi,1.43rem)/1.1 ui-monospace,monospace;white-space:nowrap}
    .note{margin-top:.44rem;color:#435a77;font-size:.71rem}
    </style><div class="counter"><img class="art" alt="" aria-hidden="true"><div class="sheet">
      <p class="index">Returns desk · estimate only</p><h2>Refund estimator</h2>
      <div class="data" hidden>
        <fieldset><legend>Choose tickets to include</legend><div class="tickets"></div></fieldset>
        <dl><div class="line"><dt>Selected face value</dt><dd class="sum"></dd></div>
          <div class="line"><dt class="rate"></dt><dd class="before"></dd></div>
          <div class="line"><dt>Fee deducted</dt><dd class="fee"></dd></div></dl>
      </div>
      <div class="copy" role="status"><span class="state"></span><strong></strong></div>
      <p class="note">Estimate from supplied policy inputs. No refund is requested.</p></div></div>`;
    const find=s=>root.querySelector(s);
    this.#bits={data:find('.data'),tickets:find('.tickets'),sum:find('.sum'),rate:find('.rate'),
      before:find('.before'),fee:find('.fee'),state:find('.state'),total:find('strong')};
    find('img').src=counterArt;
    this.#rebuild();
  }
  set policy(value){
    this.#quote=null;
    const {currency,basisPoints,fixedFeeMinor,lines}=value||{};
    if (typeof currency==='string' && /^[A-Z]{3}$/.test(currency) && below(basisPoints,10_000) &&
      below(fixedFeeMinor,100_000_000) && Array.isArray(lines) && lines.length<=20 && lines.length>0){
      const rows=[];
      for (const line of lines){
        const label=safeText(line?.label);
        if(!label || !below(line?.minor,100_000_000) || typeof line?.eligible!=='boolean') break;
        rows.push({label,minor:line.minor,eligible:line.eligible,reason:safeText(line?.reason)});
      }
      if (rows.length===lines.length) {
        const format=new Intl.NumberFormat('en-US',{style:'currency',currency,currencyDisplay:'code'});
        const divisor=10**format.resolvedOptions().maximumFractionDigits;
        this.#quote={rows,basisPoints,fixedFeeMinor,money:minor=>format.format(minor/divisor).replace(/\u00a0/g,' ')};
      }
    }
    this.#rebuild();
  }
  #rebuild(){
    this.#bits.tickets.replaceChildren();
    this.#checks=[];
    if(this.#quote){
      const fragment=document.createDocumentFragment();
      for(const p of this.#quote.rows){
        const label=document.createElement('label');
        label.className='slip';
        const input=document.createElement('input');
        input.type='checkbox';input.checked=p.eligible;input.disabled=!p.eligible;
        input.addEventListener('change',()=>this.#update());
        const name=document.createElement('span');
        name.className='ticket';name.textContent=p.label;
        if(!p.eligible){
          const reason=document.createElement('span');
          reason.className='blocked';reason.textContent=p.reason||'Not eligible';
          name.append(reason);
        }
        const amount=document.createElement('span');
        amount.className='amount';amount.textContent=this.#quote.money(p.minor);
        label.append(input,name,amount);
        fragment.append(label);
        this.#checks.push({input,minor:p.minor});
      }
      this.#bits.tickets.append(fragment);
    }
    this.#update();
  }
  #update(){
    const {data,sum,rate,before,fee,state,total}=this.#bits;
    if(!this.#quote){
      data.hidden=true;state.textContent='No valid refund policy supplied.';total.textContent='';return;
    }
    const {basisPoints,fixedFeeMinor,money}=this.#quote;
    const selected=this.#checks.reduce((s,r)=>r.input.checked&&!r.input.disabled?s+r.minor:s,0);
    const gross=Math.floor((selected*basisPoints+5000)/10000);
    const chargedFee=Math.min(gross,fixedFeeMinor);
    sum.textContent=money(selected);
    rate.textContent=`Eligible share (${basisPoints/100}%)`;
    before.textContent=money(gross);
    fee.textContent=money(chargedFee);
    state.textContent='Estimated refund';
    total.textContent=money(gross-chargedFee);
    data.hidden=false;
  }
}
if(!customElements.get('atlas-refund-estimator'))customElements.define('atlas-refund-estimator',AtlasRefundEstimator);
