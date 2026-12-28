/** Drawings made for the biography. They explain an idea; none of them shows a real installation, and each says so in its caption. */
const blades = Array.from({ length: 9 }, (_, i) => 226 + i * 58), bubbles = Array.from({ length: 26 }, (_, i) => ({ x: 214 + (i * 197) % 520, r: 1.6 + (i * 7) % 5 * .7, d: (i * 1.37) % 7, s: 5 + (i * 3) % 4 }));
export function CoolingLoop() {
  return <figure className="drawing loop" data-art="off"><svg viewBox="0 0 1200 520" role="img" aria-label="Illustration: servers immersed in a tank of fluid. The fluid warms as it rises between them, leaves for a heat exchanger that recovers the heat, and returns cool.">
    <defs>
      <linearGradient id="fluid" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#0b5561"/><stop offset=".62" stopColor="#1d7a78"/><stop offset="1" stopColor="#c98a4e"/></linearGradient>
      <linearGradient id="blade" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#0a2a31"/><stop offset="1" stopColor="#4a2f1f"/></linearGradient>
      <radialGradient id="warmth"><stop offset="0" stopColor="#ffb36b" stopOpacity=".6"/><stop offset="1" stopColor="#ffb36b" stopOpacity="0"/></radialGradient>
    </defs>
    <path className="loop-floor" d="M40 462H1160"/><path className="loop-ticks" d="M40 470H1160"/>
    <rect x="184" y="150" width="576" height="296" rx="4" fill="url(#fluid)" opacity=".55"/><path d="M184 150c48-7 96 7 144 0s96 7 144 0 96 7 144 0 96 7 144 0" className="loop-surface"/>
    {blades.map((x, i) => <g key={x}><rect x={x} y="186" width="34" height="238" rx="2" fill="url(#blade)" className="loop-blade"/><path className="loop-fins" d={`M${x + 6} 204h22m-22 16h22m-22 16h22m-22 16h22m-22 74h22m-22 16h22m-22 16h22m-22 16h22`}/><rect x={x + 8} y="268" width="18" height="40" rx="1.5" className="loop-chip" style={{ animationDelay: `${i * -.7}s` }}/></g>)}
    <g className="loop-bubbles">{bubbles.map((b, i) => <circle key={i} cx={b.x} cy="430" r={b.r} style={{ animationDuration: `${b.s}s`, animationDelay: `${-b.d}s` }}/>)}</g>
    <path className="loop-tank" d="M170 120V446a10 10 0 0 0 10 10H764a10 10 0 0 0 10-10V120M158 120h28m576 0h28"/>
    <path className="loop-pipe" d="M774 180H880V120H960"/><path className="loop-pipe" d="M960 400H880V424H774"/><path className="loop-hot" d="M774 180H880V120H960"/><path className="loop-cool" d="M960 400H880V424H774"/>
    <ellipse cx="1034" cy="260" rx="150" ry="190" fill="url(#warmth)" className="loop-glow"/><rect className="loop-tank" x="960" y="96" width="120" height="328" rx="6"/><path className="loop-coil" d="M960 120h84a14 14 0 0 1 0 28h-48a14 14 0 0 0 0 28h48a14 14 0 0 1 0 28h-48a14 14 0 0 0 0 28h48a14 14 0 0 1 0 28h-48a14 14 0 0 0 0 28h48a14 14 0 0 1 0 28h-48a14 14 0 0 0 0 28h48a14 14 0 0 1 0 28h-84"/>
    <g className="loop-rise"><path d="M1104 200c14-10 0-22 14-32"/><path d="M1104 270c14-10 0-22 14-32"/><path d="M1104 340c14-10 0-22 14-32"/></g>
    <g className="drawing-words"><text x="184" y="104">Servers, immersed</text><text x="600" y="104">Fluid surface</text><text x="800" y="104">Warm</text><text x="800" y="450">Cool</text><text x="960" y="78">Heat exchanger</text><text x="1132" y="262">Heat</text><text x="1132" y="282">recovered</text></g>
  </svg><figcaption>Illustration of the principle of immersion cooling, not a real installation.</figcaption></figure>;
}
const cable = Array.from({ length: 37 }, (_, i) => { const t = i / 36, x = 330 + t * 760, y = 96 + 238 * (1 - (2 * t - 1) ** 2); return [x, y] as const; }), side = Array.from({ length: 14 }, (_, i) => { const t = i / 13; return [330 - t * 330, 96 + t * t * 120 + t * 150] as const; }), far = Array.from({ length: 6 }, (_, i) => { const t = i / 5; return [1090 + t * 110, 96 + t * t * 40 + t * 60] as const; });
const tower = (x: number, k = 1) => <g transform={`translate(${x} 0)`}><path className="gate-steel" d={`M${-17 * k} 470 ${-13 * k} 84h${5 * k}V470ZM${8 * k} 84h${5 * k}L${17 * k} 470H${8 * k}Z`}/>{[96, 160, 226, 296].map(y => <path key={y} className="gate-steel" d={`M${-14 * k} ${y}h${28 * k}v${10}h${-28 * k}Z`}/>)}<path className="gate-line" d={`M${-10 * k} 386 ${10 * k} 440M${10 * k} 386 ${-10 * k} 440`}/></g>;
export function GoldenGate() {
  return <figure className="drawing gate" data-art="off"><svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Illustration: the Golden Gate Bridge rising out of the fog.">
    <defs><linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e9edee" stopOpacity="0"/><stop offset=".45" stopColor="#e9edee" stopOpacity=".92"/><stop offset="1" stopColor="#e4e8e9"/></linearGradient></defs>
    <circle className="gate-sun" cx="720" cy="210" r="92"/><path className="gate-hills" d="M0 400C120 330 190 350 300 372S520 330 640 352 860 300 980 318s150-10 220-30V520H0Z"/>
    {[cable, side, far].map((line, i) => <g key={i}><path className="gate-cable" d={`M${line.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}`}/>{line.map(([x, y]) => <path key={x} className="gate-line" d={`M${x.toFixed(1)} ${y.toFixed(1)}V352`}/>)}</g>)}
    <path className="gate-steel" d="M0 350H1200v5H0Z"/><path className="gate-line" d="M0 368H1200M0 355 12 368 24 355 36 368 48 355"/>{tower(330)}{tower(1090, .92)}
    <g className="gate-fog"><path fill="url(#mist)" d="M-200 372c160-60 260 20 420-16s240-40 380 0 240 34 380-6 260-10 420 20V540H-200Z"/></g><g className="gate-fog slow"><path fill="url(#mist)" d="M-200 420c200-50 300 24 480-8s280-34 440 4 260 20 380-10 200 0 300 14V540H-200Z"/></g>
  </svg><figcaption>Illustration: the Golden Gate Bridge, San Francisco.</figcaption></figure>;
}
// The shoreline, simplified from geographic coordinates (latitude, longitude).
const place = (lat: number, lon: number) => [(lon + 122.74) * 792, (38.12 - lat) * 1000] as const, line = (all: number[][]) => all.map(([a, b]) => place(a, b).map(v => v.toFixed(0)).join(' ')).join('L');
const ocean = `M0 0L${line([[38.12, -122.9], [37.9, -122.7], [37.86, -122.58], [37.815, -122.53], [37.83, -122.48], [37.81, -122.477], [37.788, -122.512], [37.73, -122.508], [37.63, -122.495], [37.5, -122.48], [37.44, -122.445], [37.25, -122.415], [37.11, -122.33], [37.08, -122.26]])}L0 1040Z`;
const bay = `M${line([[37.81, -122.477], [37.808, -122.415], [37.79, -122.388], [37.725, -122.36], [37.66, -122.385], [37.615, -122.36], [37.585, -122.31], [37.53, -122.25], [37.51, -122.2], [37.46, -122.11], [37.43, -122.02], [37.46, -121.98], [37.52, -122.08], [37.63, -122.15], [37.71, -122.23], [37.77, -122.3], [37.83, -122.3], [37.87, -122.315], [37.91, -122.39], [37.965, -122.42], [38.0, -122.36], [38.06, -122.27], [38.11, -122.4], [38.07, -122.5], [37.98, -122.48], [37.93, -122.49], [37.875, -122.44], [37.855, -122.475], [37.83, -122.48]])}Z`;
const spots = [{ name: 'San Francisco', note: 'US mission, hackathons', at: place(37.77, -122.43) }, { name: 'Stanford', note: 'Decision-Grade AI hackathon', at: place(37.4275, -122.17) }, { name: 'Cupertino', note: 'Apple Park', at: place(37.335, -122.01) }, { name: 'San Jose', note: 'NVIDIA GTC', at: place(37.33, -121.889) }];
export function BayMap() {
  return <figure className="drawing bay-map"><svg viewBox="0 0 800 960" role="img" aria-label="Schematic map of the San Francisco Bay Area showing San Francisco, Stanford, Cupertino and San Jose.">
    <path className="map-water" d={ocean}/><path className="map-water" d={bay}/><path className="map-road" d={`M${spots.map(s => s.at.map(v => v.toFixed(0)).join(' ')).join('L')}`}/>
    {spots.map((s, i) => { const [x, y] = s.at, up = i === 3 ? 74 : i === 2 ? -34 : 0, left = i === 2 || i === 1; return <g key={s.name}><circle className="map-ring" cx={x} cy={y} r="13"/><circle className="map-dot" cx={x} cy={y} r="5"/><text className="map-name" x={left ? x - 24 : i === 3 ? x + 8 : x + 26} y={y + 2 + up} textAnchor={left ? 'end' : i === 3 ? 'middle' : 'start'}>{s.name}</text><text className="map-note" x={left ? x - 24 : i === 3 ? x + 8 : x + 26} y={y + 27 + up} textAnchor={left ? 'end' : i === 3 ? 'middle' : 'start'}>{s.note}</text></g>; })}
  </svg><figcaption>Schematic map. CES, in Las Vegas, lies beyond its edge.</figcaption></figure>;
}
