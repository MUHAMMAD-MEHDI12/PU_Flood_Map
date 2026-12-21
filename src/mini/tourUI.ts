export function tourUI() {
  const el = document.createElement('div');
  el.id = 'pu-ride';
  el.innerHTML = `<style>
#pu-ride{position:fixed;inset:0;pointer-events:none;color:white;font:500 13px/1.4 system-ui;z-index:50;animation:pu-in .45s ease-out;--ink:#092c35ed;user-select:none}
@keyframes pu-in{from{opacity:0;transform:translateY(8px)}}
#pu-ride *{box-sizing:border-box}
#pu-ride button,#pu-ride select{pointer-events:auto;cursor:pointer;background:var(--ink);color:white;font:inherit;border:1px solid #ffffff36;border-radius:16px;min-height:40px;padding:7px 13px;touch-action:none}
#pu-ride button:active,#pu-ride button:hover,#pu-ride button[aria-pressed=true]{background:#126759}
#pu-ride button:focus-visible{outline:3px solid #ffcd62}
#pu-ride .row{display:flex;align-items:center;gap:6px}
#pu-ride .card{background:var(--ink);border-radius:16px;padding:10px 15px;box-shadow:0 3px 12px #0002}
#pu-ride .pos{position:absolute;left:16px;top:16px}
#pu-ride #radar{padding:0;overflow:hidden;border-radius:50%;border:3px solid white;width:105px;height:105px}
#pu-ride canvas{width:100%;height:100%}
#pu-ride small{display:block;color:#a2e4d2;font-size:10px;text-transform:uppercase;font-weight:700;letter-spacing:1.5px}
#pu-ride strong{font-size:17px;display:block}
#pu-ride .actions{position:absolute;right:16px;top:16px;flex-wrap:wrap;justify-content:flex-end;max-width:52vw}
#pu-ride .readout{position:absolute;left:16px;bottom:16px;font-variant-numeric:tabular-nums}
#pu-ride .tools{position:absolute;right:16px;bottom:16px}
#pu-ride .hint{position:absolute;bottom:21px;left:50%;transform:translateX(-50%);background:#092c35db;padding:8px 14px;border-radius:16px;white-space:nowrap;font-size:12px}
#pu-ride .pad{display:none;position:absolute;bottom:12px;gap:6px}
#pu-ride .pad button{font-size:21px;min-width:56px;height:56px}
#pu-ride #mode{background:#ffcf69;color:#173038;font-weight:750}
#pu-ride #notice{position:absolute;top:27%;left:50%;transform:translateX(-50%);text-align:center}
#pu-ride #notice:empty{display:none}
@media(max-width:1000px),(pointer:coarse){
#pu-ride .hint{display:none}#pu-ride .pad{display:flex}#pu-ride .tools{bottom:75px;right:8px}
#pu-ride .readout{bottom:75px;left:8px}#pu-ride .pos{left:8px;top:8px}
#pu-ride .card{padding:6px 9px;border-radius:12px;font-size:11px}
#pu-ride strong{font-size:13px}#pu-ride #radar{width:68px;height:68px}
#pu-ride button,#pu-ride select{font-size:12px;padding:5px 8px;min-height:34px}
#pu-ride .actions{right:8px;top:8px}#pu-ride #place{max-width:190px}
}
@media(max-width:660px){#pu-ride .actions{top:88px;left:8px;right:auto;max-width:98vw;justify-content:flex-start}#pu-ride select{max-width:42vw}#pu-ride .tools{bottom:134px}#pu-ride #notice{top:33%}}
#pu-ride #locator{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#pu-ride .tools{flex-wrap:wrap;justify-content:flex-end;max-width:47vw}
#pu-ride .hint{bottom:73px}
#pu-ride #pace[hidden]{display:none}
@media(max-width:660px){
#pu-ride .tools{max-width:96vw;bottom:135px}
#pu-ride .actions{gap:3px}
#pu-ride select{max-width:32vw}
#pu-ride #notice{top:41%}
#pu-ride .tools button{padding:4px 7px}
}
</style>
<div class="row pos"><button id="radar" title="Expand map (M)"><canvas width="320" height="320"></canvas></button><div class="card" id="place"><small>PU Cycle Tour</small><strong></strong><span></span></div></div>
<div class="row actions"><select aria-label="Ride destination"><option value="">Free ride</option></select><button id="mode">▶ Play tour</button><button id="pace" title="Tour speed">1×</button><button id="leave">Exit tour</button></div>
<div id="notice" class="card"></div>
<div class="card readout"><small>Ride stats</small><strong id="speed"></strong><span id="distance"></span></div>
<div class="hint">WASD · Ride &nbsp; Space · Brake &nbsp; Drag · Look &nbsp; B · Bell &nbsp; R · Reset</div>
<div class="row tools"><button id="above">Overhead</button><button id="whole">Campus</button><button id="reset">Reset</button><button id="camera">Camera</button><button id="sound">Sound off</button><button id="full" title="Fullscreen">⛶</button></div>
<div class="pad" style="left:8px"><button data-key="a">◀</button><button data-key="d">▶</button><button id="bell" aria-label="Bell">♬</button></div><div class="pad" style="right:8px"><button data-key="s">▼</button><button data-key="w">▲</button></div>`;
  const overlay = document.createElement('canvas');
  overlay.id = 'locator';
  overlay.hidden = true;
  el.prepend(overlay);
  document.body.append(el);
  const get = (id: string) => el.querySelector<HTMLElement>('#' + id)!;
  const map = el.querySelector<HTMLCanvasElement>('#radar canvas')!,
    c = map.getContext('2d')!;
  return {
    el,
    get,
    map,
    c,
    select: el.querySelector('select')!,
    title: el.querySelector('strong')!,
    subtitle: el.querySelector('span')!,
  };
}

export function sounds() {
  let audio: AudioContext | undefined, chain: GainNode | undefined;
  function enable() {
    if (!audio) {
      audio = new AudioContext();
      const buffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const wind = audio.createBufferSource(),
        filter = audio.createBiquadFilter();
      wind.buffer = buffer;
      wind.loop = true;
      filter.frequency.value = 450;
      chain = audio.createGain();
      chain.gain.value = 0;
      wind.connect(filter).connect(chain).connect(audio.destination);
      wind.start();
    }
    void audio.resume();
  }
  return {
    enable,
    update(speed: number) {
      if (chain) chain.gain.value = Math.min(0.15, speed * 0.018);
    },
    bell() {
      enable();
      const a = audio!;
      for (const f of [1270, 1910]) {
        const osc = a.createOscillator(),
          g = a.createGain();
        osc.frequency.value = f;
        g.gain.value = 0.1;
        g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.8);
        osc.connect(g).connect(a.destination);
        osc.start();
        osc.stop(a.currentTime + 0.85);
      }
    },
    close() {
      void audio?.close();
      audio = undefined;
      chain = undefined;
    },
  };
}
