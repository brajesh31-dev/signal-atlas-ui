const terminalArt = new URL('./receipt-terminal.webp', import.meta.url).href;
const limit = 100_000_000;
const shortText = (value, size) => typeof value === 'string' ? value.trim().slice(0, size) : '';
const part = (type, className, value) => {
  const node = document.createElement(type);
  if (className) node.className = className;
  if (value) node.textContent = value;
  return node;
};

export class AtlasFareBreakdown extends HTMLElement {
  #quote = null;
  #elements;
  constructor() {
    super();
    const root = this.attachShadow({mode:'open'});
    root.innerHTML = `<style>
    :host{display:block;color:#172b50;font:500 1rem/1.35 system-ui;container-type:inline-size}
    *{box-sizing:border-box}
    .terminal{position:relative;isolation:isolate;padding:clamp(.5rem,5cqi,2rem);
      border:1px solid #7c96ba;background:#204986;overflow:hidden}
    .photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 28%;z-index:-1}
    .paper{margin:clamp(1.2rem,11cqi,4.75rem) auto 0;max-width:28rem;
      background:#fffaf0;box-shadow:0 .65rem 1.5rem #07182988;border-top:3px solid #122956;border-bottom:3px dotted #557092;padding:clamp(.65rem,4cqi,1.4rem)}
    header{display:grid;grid-template-columns:1fr auto;align-items:end;gap:.35rem .7rem}
    h2,p{margin:0}h2{font-size:clamp(1.25rem,5cqi,2.05rem);letter-spacing:-.055em;line-height:1.03;overflow-wrap:anywhere}
    .eyebrow,.totalLabel{font:740 .66rem/1.35 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;color:#35578b}
    .eyebrow{grid-column:1/-1}.total{text-align:right;white-space:nowrap}
    .total strong{font:770 clamp(.98rem,4.6cqi,1.68rem)/1.1 ui-monospace,monospace}
    .summary{margin:.52rem 0;color:#3d5271;font-size:.78rem;line-height:1.5;overflow-wrap:anywhere}
    details{border-top:1px dashed #577096;margin-top:.66rem}
    summary{color:#173968;cursor:pointer;min-height:44px;line-height:1.25;padding:.6rem .18rem .55rem;font-weight:730}
    summary:focus-visible{outline:2px solid #23529e;outline-offset:2px}
    .items{margin:0;display:grid;gap:.32rem;min-width:0}
    .line{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.65rem;border-bottom:1px solid #ddd8cd;padding:.27rem .13rem .42rem;font-size:.84rem}
    .line dt{overflow-wrap:anywhere}.line dd{margin:0;text-align:right;font-family:ui-monospace,monospace;white-space:nowrap}
    .credit dd{color:#21477b}
    .legend{font-size:.7rem;color:#3d5271;margin-top:.52rem}
    details[open] .items{animation:print-feed .24s ease-out both}
    @keyframes print-feed{from{transform:translateY(-4px);opacity:.65}to{transform:none;opacity:1}}
    @media(prefers-reduced-motion:reduce){details[open] .items{animation:none}}
    </style><div class="terminal"><img class="photo" alt="" aria-hidden="true">
      <div class="paper"><header><p class="eyebrow">Quote receipt</p><h2></h2><div class="total"><p class="totalLabel">Quoted total</p><strong></strong></div></header>
      <p class="summary" role="status"></p><details><summary>Inspect fare line items</summary><dl class="items"></dl></details>
      <p class="legend">Quote only. No payment is made.</p></div></div>`;
    const find = selector => root.querySelector(selector);
    this.#elements = {total:find('strong'), title:find('h2'), status:find('[role=status]'),
      items:find('.items'), details:find('details')};
    find('img').src = terminalArt;
    this.#render();
  }
  set quote(input) {
    const currency = input && shortText(input.currency, 4);
    const lines = input?.items;
    const title = shortText(input?.title,80);
    this.#quote = null;
    if (typeof currency === 'string' && /^[A-Z]{3}$/.test(currency)
      && Array.isArray(lines) && lines.length > 0 && lines.length <= 24) {
      const format = new Intl.NumberFormat('en-US',{style:'currency',currency,currencyDisplay:'code'});
      const scale = 10 ** format.resolvedOptions().maximumFractionDigits;
      const copy = [];
      for (const item of lines) {
        const label = shortText(item?.label,120);
        if (!label || !Number.isSafeInteger(item?.minor) || Math.abs(item.minor) > limit) break;
        copy.push({label,minor:item.minor});
      }
      if (copy.length === lines.length) this.#quote = {title,copy,
        money:(minor) => format.format(minor / scale).replace(/\u00a0/g,' ')};
    }
    this.#render();
  }
  #render() {
    const {title,total,status,items,details} = this.#elements;
    const quote = this.#quote;
    title.textContent = quote?.title || 'Fare breakdown';
    items.replaceChildren();
    if (!quote) {
      total.textContent = '—';
      status.textContent = 'No valid fare quote supplied.';
      details.open = false;
      details.hidden = true;
      return;
    }
    const charges = quote.copy.reduce((sum,line) => sum + Math.max(line.minor,0),0);
    const credits = quote.copy.reduce((sum,line) => sum + Math.min(line.minor,0),0);
    const net = charges + credits;
    total.textContent = quote.money(net);
    status.textContent = `Charges ${quote.money(charges)} · Credits ${quote.money(-credits)}` +
      (net < 0 ? ' · Net credit' : '');
    for (const line of quote.copy) {
      const row = part('div',line.minor < 0 ? 'line credit' : 'line');
      row.append(part('dt','',line.label + (line.minor < 0 ? ' (credit)' : '')),
        part('dd','',quote.money(line.minor)));
      items.append(row);
    }
    details.hidden = false;
  }
}

if (!customElements.get('atlas-fare-breakdown')) customElements.define('atlas-fare-breakdown',AtlasFareBreakdown);
