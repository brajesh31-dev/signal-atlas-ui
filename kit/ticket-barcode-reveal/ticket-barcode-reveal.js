const hardware = new URL('./barcode-reader.webp', import.meta.url).href;
const svgNS = 'http://www.w3.org/2000/svg';
const small = (value,max) => typeof value==='string' ? value.trim().slice(0,max):'';
export class AtlasTicketBarcodeReveal extends HTMLElement {
  #ticket=null;
  #bits;
  constructor(){
    super();
    const root=this.attachShadow({mode:'open'});
    root.innerHTML=`<style>
    :host{display:block;container-type:inline-size;color:#142d54;font:500 1rem/1.4 system-ui}
    *{box-sizing:border-box}h2,p{margin:0}[hidden]{display:none!important}
    .body{position:relative;isolation:isolate;border:1px solid #8aa4c9;background:#264979;padding:clamp(.66rem,4cqi,1.65rem)}
    .photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1}
    .shell{max-width:33rem;margin:clamp(.45rem,4cqi,1.3rem) auto 0;padding:clamp(.6rem,3cqi,1.1rem);
      background:#f5f8fd;border:1px solid #839bc0;box-shadow:0 .48rem 1.3rem #071e3d9e}
    .model{font:750 .65rem/1.35 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.13em;color:#385b8c}
    h2{font-size:clamp(1.25rem,5cqi,2.05rem);letter-spacing:-.052em;line-height:1.05;margin:.22rem 0 .52rem}
    .info{font-size:.78rem;color:#375378;margin:.23rem 0 .42rem}
    details{background:#dae5f5;border:1px solid #7f9cc8;border-bottom:3px solid #2f579c}
    summary{min-height:47px;padding:.62rem .72rem;cursor:pointer;color:#143963;font-weight:760;
      background:repeating-linear-gradient(0deg,#e8f0fb 0 3px,#dfeaf9 3px 4px)}
    summary:focus-visible{outline:2px solid #194e9c;outline-offset:2px}
    .opened{display:none}details[open] .opened{display:inline}details[open] .closed{display:none}
    .paper{background:#fff;margin:.42rem;padding:.48rem;}
    .barcode{display:block;color:#111;margin:auto;max-width:100%;width:auto;height:clamp(4.25rem,16cqi,5.15rem)}
    .human{text-align:center;margin:.4rem 0 0;font-size:.72rem;color:#33537b}
    .human code{display:block;width:fit-content;max-width:100%;margin:0 auto;font:740 .94rem ui-monospace,monospace;
      color:#172c4e;overflow-wrap:anywhere;white-space:pre-wrap;user-select:text}
    details[open] .paper{animation:ticket-rise .26s cubic-bezier(.22,.76,.21,1) both}
    @keyframes ticket-rise{from{transform:translateY(5px);opacity:.52}to{transform:none;opacity:1}}
    @media(prefers-reduced-motion:reduce){details[open] .paper{animation:none}}
    </style><section class="body"><img class="photo" alt="" aria-hidden="true"><div class="shell">
      <p class="model">Reader window</p><h2>Ticket barcode</h2><p class="info"></p>
      <details><summary><span class="closed">Reveal ticket barcode</span><span class="opened">Hide ticket barcode</span></summary>
        <div class="paper"><svg class="barcode" shape-rendering="crispEdges" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"></svg>
        <p class="human">Equivalent text identifier <code></code></p></div></details>
    </div></section>`;
    const find=s=>root.querySelector(s);
    this.#bits={info:find('.info'),details:find('details'),switcher:find('summary'),bars:find('svg'),identifier:find('code')};
    find('img').src=hardware;
    root.addEventListener('keydown',event=>{
      if(event.key==='Escape' && this.#bits.details.open){
        event.stopPropagation();this.#bits.details.open=false;this.#bits.switcher.focus();
      }
    });
    this.#render();
  }
  set ticket(value){
    const identifier=value?.identifier;
    const modules=value?.modules;
    const label=small(value?.label,80);
    this.#ticket=(typeof identifier==='string' && /^[ -~]{1,64}$/.test(identifier) && identifier.trim() && typeof modules==='string' && /^(?=[01]{24,480}$)1[01]*1$/.test(modules)
      && modules.includes('0')) ? {identifier,modules,label}:null;
    this.#render();
  }
  #render(){
    const {info,details,bars,identifier}=this.#bits;
    details.open=false;
    bars.replaceChildren();identifier.textContent='';
    details.hidden=!this.#ticket;
    if(!this.#ticket){info.textContent='No barcode and matching identifier supplied.';return;}
    const {modules,label}=this.#ticket;
    info.textContent=label || 'Open the window to read or scan the supplied code.';
    const quiet=12, w=modules.length+2*quiet, h=44;
    bars.setAttribute('viewBox',`0 0 ${w} ${h}`);
    bars.setAttribute('width',w*2);
    bars.setAttribute('height',h);
    bars.setAttribute('preserveAspectRatio','xMidYMid meet');
    for(let i=0;i<modules.length;){
      if(modules[i]==='0'){i++;continue;}
      let end=i+1;
      while(modules[end]==='1')end++;
      const bar=document.createElementNS(svgNS,'rect');
      bar.setAttribute('x',i+quiet);bar.setAttribute('y',0);bar.setAttribute('width',end-i);
      bar.setAttribute('height',h);bar.setAttribute('fill','currentColor');
      bars.append(bar);i=end;
    }
    identifier.textContent=this.#ticket.identifier;
  }
}
if(!customElements.get('atlas-ticket-barcode-reveal'))customElements.define('atlas-ticket-barcode-reveal',AtlasTicketBarcodeReveal);
