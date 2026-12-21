const casePhoto = new URL('./transfer-reader.webp', import.meta.url).href;
const bound = 3_600_000;
const isInstant = number => Number.isSafeInteger(number) && Math.abs(number) <= 8.64e15 - bound && number % 1000 === 0;
const time = new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const exactStamp = ms => time.format(ms)+' UTC';
const interval = (ms) => {
  const seconds = Math.abs(ms)/1000;
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
};

export class AtlasTransferValidity extends HTMLElement {
  #window = null;
  #bits;
  constructor() {
    super();
    const root = this.attachShadow({mode:'open'});
    root.innerHTML = `<style>
    :host{display:block;color:#132d55;font:500 1rem/1.4 system-ui;container-type:inline-size}
    *{box-sizing:border-box}h2,p,dd,dl{margin:0}[hidden]{display:none!important}
    .case{position:relative;isolation:isolate;padding:clamp(.7rem,4cqi,1.6rem);background:#234d87;border:1px solid #6e89b1}
    .photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1}
    .plate{max-width:35rem;margin:clamp(.55rem,5cqi,1.25rem) auto 0;padding:clamp(.6rem,3.5cqi,1.1rem);background:#f8fbff;border:1px solid #7c97bd;box-shadow:0 .65rem 1.65rem #061d45aa}
    .strap{color:#375987;font:740 .65rem/1.35 ui-monospace,monospace;letter-spacing:.11em;text-transform:uppercase}
    h2{font-size:clamp(1.35rem,6cqi,2.3rem);letter-spacing:-.055em;line-height:1.05;margin:.2rem 0 .55rem}
    .board{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.34rem;
      border-left:4px solid #3464a7;background:#e7effb;padding:.47rem .65rem;min-height:3.75rem}
    .board[data-state=valid]{border-color:#2659a3}
    .board[data-state=expired]{border-color:#9a5a07;background:#fff0cd}
    .state{font-weight:760}.clock{font:740 clamp(1rem,4cqi,1.32rem)/1.2 ui-monospace,monospace}
    .facts{display:grid;gap:.24rem;margin:.55rem 0}
    .facts div{display:grid;grid-template-columns:minmax(4.65rem,.6fr) 1.7fr;gap:.55rem;padding:.17rem 0;border-bottom:1px solid #d6e0ed;font-size:.79rem}
    dt{font-weight:720}dd{font-family:ui-monospace,monospace}
    .track{position:relative;margin:.75rem 0 0;padding:0 .42rem;background:#ecf2fb;border:1px solid #92aacf}
    .track label{display:block;font-size:.76rem;font-weight:730;margin-top:.36rem}
    .rail{display:block;position:relative;height:44px;margin:0 .15rem}
    .band{position:absolute;inset:calc(50% - 3px) .44rem auto;height:6px;background:#c0cee5;pointer-events:none}
    .span{position:absolute;inset:0 auto 0 var(--begin);width:calc(var(--end) - var(--begin));background:#527bb5}
    input{appearance:none;position:absolute;inset:0;width:100%;height:44px;margin:0;background:transparent;cursor:ew-resize}
    input::-webkit-slider-runnable-track{height:8px;background:transparent}
    input::-webkit-slider-thumb{appearance:none;width:16px;height:26px;border-radius:0;background:#ffdc72;border:2px solid #153965;transform:translateY(-9px)}
    input::-moz-range-track{height:8px;background:transparent}
    input::-moz-range-thumb{width:12px;height:22px;border-radius:0;background:#ffdc72;border:2px solid #153965}
    input:focus-visible{outline:2px solid #264e9e;outline-offset:1px}button:focus-visible{outline:2px solid #264e9e;outline-offset:2px}
    .reset{display:flex;align-items:center;justify-content:space-between;gap:.25rem;flex-wrap:wrap;color:#3c5573;font-size:.72rem}
    button{font:740 .73rem system-ui;color:#183e79;background:#f9fcff;border:1px solid #8ba2c7;min-height:44px;margin:.14rem 0;padding:.25rem .58rem;cursor:pointer}
    .note{margin-top:.42rem;color:#526782;font-size:.71rem}
    .board[data-state=expired] .clock{animation:release .22s ease-out both}
    @keyframes release{from{transform:translateX(-3px);opacity:.68}to{transform:none;opacity:1}}
    @media(prefers-reduced-motion:reduce){.board[data-state=expired] .clock{animation:none}}
    </style><section class="case"><img class="photo" alt="" aria-hidden="true"><div class="plate">
      <p class="strap">Ticket validation · supplied times</p><h2>Transfer validity</h2>
      <div class="board" role="status"><p class="state"></p><p class="clock"></p></div>
      <div class="data" hidden>
        <dl class="facts"><div><dt>Starts</dt><dd class="start"></dd></div>
          <div><dt>Expires</dt><dd class="end"></dd></div><div><dt>Checked at</dt><dd class="asof"></dd></div></dl>
        <div class="track"><label for="check-offset">Move check time</label>
          <div class="rail"><div class="band" aria-hidden="true"><div class="span"></div></div>
            <input id="check-offset" type="range" min="-3600" max="3600" step="1" value="0"></div>
          <div class="reset"><span>1 h earlier or later</span><button type="button">Reset to reference</button></div></div>
        <p class="note">The transfer is invalid at the expiry instant. This check does not validate a real ticket.</p>
      </div></div></section>`;
    const get=selector=>root.querySelector(selector);
    this.#bits={board:get('.board'),state:get('.state'),clock:get('.clock'),data:get('.data'),start:get('.start'),
      end:get('.end'),asOf:get('.asof'),slider:get('input'),band:get('.band')};
    get('img').src=casePhoto;
    this.#bits.slider.addEventListener('input',()=>this.#render());
    get('button').addEventListener('click',()=>{this.#bits.slider.value='0';this.#render();});
    this.#render();
  }
  set window(value) {
    const {startsAt,expiresAt,referenceAt} = value || {};
    this.#window = [startsAt,expiresAt,referenceAt].every(isInstant) && startsAt < expiresAt
      ? {startsAt,expiresAt,referenceAt}:null;
    this.#bits.slider.value='0';
    this.#render();
  }
  #render() {
    const {board,state,clock,data,start,end,asOf,slider,band}=this.#bits;
    if (!this.#window) {
      data.hidden=true;board.dataset.state='unknown';
      state.textContent='No valid transfer window supplied.';
      clock.textContent='';
      return;
    }
    const {startsAt,expiresAt,referenceAt}=this.#window;
    const checked=referenceAt+Number(slider.value)*1000;
    const kind=checked < startsAt ? 'early' : checked < expiresAt ? 'valid' : 'expired';
    const duration=kind==='early'?startsAt-checked:expiresAt-checked;
    if (board.dataset.state!==kind) board.dataset.state=kind;
    state.textContent=kind==='early'?'Not yet valid':kind==='valid'?'Transfer valid':'Transfer expired';
    clock.textContent=interval(duration)+(kind==='early'?' until start':kind==='valid'?' remaining':' since expiry');
    start.textContent=exactStamp(startsAt);
    end.textContent=exactStamp(expiresAt);
    asOf.textContent=exactStamp(checked);
    slider.setAttribute('aria-valuetext',exactStamp(checked));
    const location=(stamp)=>Math.min(100,Math.max(0,((stamp-referenceAt+bound)/(2*bound))*100))+'%';
    band.style.setProperty('--begin',location(startsAt));band.style.setProperty('--end',location(expiresAt));
    data.hidden=false;
  }
}
if (!customElements.get('atlas-transfer-validity')) customElements.define('atlas-transfer-validity',AtlasTransferValidity);
