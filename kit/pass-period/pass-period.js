const validatorArt = new URL('./pass-validator.webp', import.meta.url).href;
const day = (s) => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s) || s.startsWith('0000')) return '';
  const time = new Date(s+'T00:00:00Z');
  return Number.isFinite(time.getTime()) && time.toISOString().slice(0,10)===s ? s : '';
};
const labelDay = (s) => new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}).format(new Date(s+'T00:00:00Z'));

export class AtlasPassPeriod extends HTMLElement {
  static formAssociated = true;
  #form = this.attachInternals();
  #parts;
  #passes = [];
  #initial = {from:'',to:''};
  #chosen = '';
  #disabled = false;
  constructor() {
    super();
    const root = this.attachShadow({mode:'open'});
    root.innerHTML = `<style>
    :host{display:block;color:#152c55;font:500 1rem/1.35 system-ui;container-type:inline-size}
    *{box-sizing:border-box}
    .reader{isolation:isolate;position:relative;padding:clamp(.65rem,4cqi,1.65rem);background:#285288;overflow:hidden;border:1px solid #8098bd}
    .case{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1;object-position:center}
    .interface{margin:clamp(.75rem,5cqi,2rem) auto 0;max-width:34rem;background:#f8f6ed;padding:clamp(.55rem,3.7cqi,1.12rem);box-shadow:0 .45rem 1.2rem #09265099;border:1px solid #4976a5}
    h2,p{margin:0}h2{font-size:clamp(1.2rem,4.7cqi,2.03rem);letter-spacing:-.04em}
    .plate{font:730 .66rem/1.3 ui-monospace,monospace;letter-spacing:.13em;text-transform:uppercase;color:#294b7a}
    .dates{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem;margin:.55rem 0 .65rem}
    label:has(input[type=date]){display:grid;gap:.18rem;font-size:.76rem;font-weight:750;min-width:0}
    input[type=date]{width:100%;min-width:0;min-height:44px;color:#132e59;background:#fff;border:1px solid #7996be;font:inherit;padding:.2rem .25rem}
    input:focus-visible{outline:2px solid #234d9b;outline-offset:2px}
    fieldset{border:0;padding:0;min-width:0;margin:0}legend{font-weight:740;font-size:.82rem;margin:0 0 .26rem}
    .rows{display:grid;gap:.25rem}.row{display:grid;grid-template-columns:1rem minmax(0,1fr) auto;gap:.43rem;align-items:center;padding:.43rem;background:#fffbef;border:1px solid #a5b8d3;min-height:46px;cursor:pointer}
    .row:has(:checked){border-left:5px solid #235db6;padding-left:calc(.43rem - 4px);background:#fff1c8}
    .row:has(:disabled){background:#eeedf0;cursor:default;color:#354869}
    .row input{accent-color:#234f9c;margin:0}
    .name{display:block;font-size:.85rem;overflow-wrap:anywhere}.span{display:block;color:#405777;font-size:.7rem}
    .badge{font:720 .63rem/1.2 ui-monospace,monospace;text-transform:uppercase;max-width:7ch;text-align:right}
    .badge[data-fit=true]{color:#214d87}.row:has(:checked) .badge{animation:check .2s ease-out both}
    @keyframes check{from{opacity:.55;transform:translateY(-2px)}to{opacity:1;transform:none}}
    @media(prefers-reduced-motion:reduce){.row:has(:checked) .badge{animation:none}}
    [role=status]{padding:.42rem 0;font-size:.78rem;color:#254776;min-height:2em}
    </style><div class="reader"><img class="case" alt="" aria-hidden="true"><div class="interface">
    <p class="plate">Service dates · validity check</p><h2>Pass period</h2>
    <div class="dates"><label>First travel day <input type="date"></label><label>Last travel day <input type="date"></label></div>
    <p role="status"></p><fieldset><legend>Available passes</legend><div class="rows"></div></fieldset>
    </div></div>`;
    const [from,to] = root.querySelectorAll('input');
    this.#parts = {from,to,rows:root.querySelector('.rows'),status:root.querySelector('[role=status]')};
    root.querySelector('img').src=validatorArt;
    for (const input of [from,to]) {
      input.addEventListener('input',event=>event.stopPropagation());
      input.addEventListener('change',event=>{event.stopPropagation();this.#refresh(true);});
    }
    this.#refresh();
  }
  set schedule(value) {
    const seen = new Set();
    const raw = Array.isArray(value?.passes) ? value.passes.slice(0,20) : [];
    this.#passes = raw.flatMap( pass => {
      const id = pass?.id;
      const from = day(pass?.from), to = day(pass?.to);
      const name = typeof pass?.name==='string' ? pass.name.trim().slice(0,90) : '';
      if (typeof id!=='string' || !/^[A-Za-z0-9_-]{1,40}$/.test(id) || seen.has(id) || !name || !from || !to || from>to) return [];
      seen.add(id);
      return [{id,from,to,name}];
    });
    this.#initial={from:day(value?.from),to:day(value?.to)};
    this.formResetCallback();
  }
  set #selection(id) {
    this.#chosen=id;
    this.#form.setFormValue(id || null);
  }
  get value() { return this.#chosen; }
  formResetCallback() {
    const {from,to}=this.#parts;
    from.value=this.#initial.from;
    to.value=this.#initial.to;
    this.#selection='';
    this.#refresh();
  }
  formDisabledCallback(disabled) {
    this.#disabled=disabled;
    this.#refresh();
  }
  #emit(previous) {
    this.dispatchEvent(new CustomEvent('change',{bubbles:true,composed:true,detail:{value:this.value,previous}}));
  }
  #refresh(notify=false) {
    const {from,to,rows,status}=this.#parts;
    const start=day(from.value), end=day(to.value);
    const valid=Boolean(start && end && start<=end);
    const fits=p=>valid && p.from<=start && p.to>=end;
    from.disabled=to.disabled=this.#disabled;
    const previous=this.value;
    if (!this.#passes.some(p=>p.id===previous && fits(p))) this.#selection='';
    rows.replaceChildren();
    for (const pass of this.#passes) {
      const row=document.createElement('label');
      row.className='row';
      const choice=document.createElement('input');
      choice.type='radio'; choice.name='period'; choice.value=pass.id;
      const fit=fits(pass);
      choice.checked=pass.id===this.value;
      choice.disabled=this.#disabled || !fit;
      const copy=document.createElement('span');
      const name=document.createElement('strong');
      name.className='name'; name.textContent=pass.name;
      const span=document.createElement('span');
      span.className='span'; span.textContent=`${labelDay(pass.from)} to ${labelDay(pass.to)}`;
      copy.append(name,span);
      const badge=document.createElement('span');
      badge.className='badge'; badge.dataset.fit=String(Boolean(fit));
      badge.textContent=fit?'Covers':valid?'Outside':'—';
      row.append(choice,copy,badge);
      choice.addEventListener('input',event=>event.stopPropagation());
      choice.addEventListener('change',event=>{
        event.stopPropagation();
        if (!choice.checked || choice.disabled || this.value===pass.id) return;
        const prior=this.value;
        this.#selection=pass.id;
        this.#emit(prior);
      });
      rows.append(row);
    }
    const count=this.#passes.filter(fits).length;
    status.textContent=!start || !end ? 'Enter both travel dates.' :
      !valid ? 'Last travel day must not precede the first.' :
      count === 1 ? '1 pass covers the entire period.' :
      `${count} passes cover the entire period.`;
    if (notify && previous!==this.value) this.#emit(previous);
  }
}
if (!customElements.get('atlas-pass-period')) customElements.define('atlas-pass-period',AtlasPassPeriod);
