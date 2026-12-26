// Shared shader chunks, written for this project. OCTAVES is set per quality tier.
export const noise = /* glsl */ `
float hash31(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(mix(hash31(i), hash31(i+vec3(1,0,0)), f.x), mix(hash31(i+vec3(0,1,0)), hash31(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash31(i+vec3(0,0,1)), hash31(i+vec3(1,0,1)), f.x), mix(hash31(i+vec3(0,1,1)), hash31(i+vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p){ float a = .5, s = 0.; for(int i = 0; i < OCTAVES; i++){ s += a * vnoise(p); p = p * 2.03 + vec3(17.1, 9.2, 4.7); a *= .5; } return s; }
float ridge(vec3 p){ float a = .5, s = 0.; for(int i = 0; i < OCTAVES; i++){ float n = 1. - abs(vnoise(p) * 2. - 1.); s += a * n * n; p = p * 2.1 + 7.3; a *= .5; } return s; }
`;
export const output = /* glsl */ `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;

export const surfaceVertex = /* glsl */ `
varying vec3 vObject; varying vec3 vNormalW; varying vec3 vWorld;
void main(){
  vObject = normalize(position);
  vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

/** One planetary surface shader, five terrains. SURFACE picks the terrain at compile time. */
export const surfaceFragment = /* glsl */ `
precision highp float;
uniform float uTime, uSeed, uGlow; uniform vec3 uLow, uMid, uHigh, uLight, uRim, uKey; uniform sampler2D uMap;
varying vec3 vObject; varying vec3 vNormalW; varying vec3 vWorld;
${noise}
vec3 bump(vec3 n, float h, float k){
  vec3 dx = dFdx(vWorld), dy = dFdy(vWorld); vec3 r1 = cross(dy, n), r2 = cross(n, dx);
  float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * n - k * g);
}
// Hexagonal cell distance, used for grids drawn on triplanar-ish coordinates.
float hexEdge(vec2 p){ vec2 s = vec2(1., 1.7320508); vec2 a = mod(p, s) - s*.5, b = mod(p - s*.5, s) - s*.5; vec2 g = dot(a,a) < dot(b,b) ? a : b; g = abs(g); return .5 - max(dot(g, normalize(s)), g.x); }
void main(){
  vec3 p = normalize(vObject), n = normalize(vNormalW), v = normalize(cameraPosition - vWorld);
  vec3 color; vec3 emit = vec3(0.); float h = 0., gloss = 0., relief = .0;
#if SURFACE == 0
  // Rock: ridged continents with worn basins and faint thermal fractures.
  h = fbm(p * 2.3 + uSeed) * .65 + ridge(p * 3.4 + uSeed) * .5; relief = .09;
  color = mix(uLow, uMid, smoothstep(.35, .62, h)); color = mix(color, uHigh, smoothstep(.66, .88, h));
  float crack = pow(1. - abs(vnoise(p * 6. + uSeed) * 2. - 1.), 18.); emit = uLight * crack * .55 * smoothstep(.6, .4, h);
#elif SURFACE == 1
  // Bands: a cold giant with sheared, slowly drifting storms.
  float shear = fbm(vec3(p.xz * 2.2, p.y * 3. + uTime * .012) + uSeed);
  float band = sin(p.y * 17. + shear * 5.5) * .5 + .5; float fine = fbm(vec3(p.x * 3., p.y * 26. + shear * 4., p.z * 3.) + uSeed);
  h = band * .55 + fine * .5; relief = .012;
  color = mix(uLow, uMid, smoothstep(.2, .6, h)); color = mix(color, uHigh, smoothstep(.62, .95, h)); gloss = .15;
#elif SURFACE == 2
  // Mist: folded fog over a hidden land, threaded with light.
  vec3 q = p * 1.7 + uSeed; float a = fbm(q + uTime * .018), b = fbm(q * 1.6 + a * 2.6 - uTime * .012); h = fbm(q + vec3(a, b, a) * 2.2); relief = .035;
  color = mix(uLow, uMid, smoothstep(.28, .58, h)); color = mix(color, uHigh, smoothstep(.55, .82, b) * .8);
  emit = uLight * pow(1. - abs(h * 2. - 1.02), 22.) * .85 + uHigh * smoothstep(.62, .9, h) * .22;
#elif SURFACE == 3
  // Terroir: stepped slopes, vine rows, river light.
  h = fbm(p * 2.1 + uSeed) * .8 + fbm(p * 6. + uSeed) * .22; relief = .075;
  float land = smoothstep(.44, .47, h), step1 = fract(h * 26.), terrace = smoothstep(.0, .18, step1) * smoothstep(1., .72, step1);
  float rows = .72 + .28 * sin((p.x * 1.2 + p.y * .7) * 150. + h * 40.);
  vec3 soil = mix(uMid, uHigh, smoothstep(.5, .72, h)); color = mix(uLow, soil * (.55 + .5 * terrace) * mix(1., rows, .55), land);
  h += terrace * .05; gloss = (1. - land) * .9; float cloud = smoothstep(.56, .8, fbm(p * 3.2 + vec3(uTime * .01, 0., uSeed + 5.))); color = mix(color, vec3(1., .93, .84), cloud * .55);
#elif SURFACE == 4
  // Digital Earth: real coastlines, a survey grid and cities that keep talking.
  vec2 uv = vec2(atan(p.z, -p.x) / 6.2831853 + .5, asin(clamp(p.y, -1., 1.)) / 3.14159265 + .5);
  vec2 du = vec2(fract(uv.x + .5) - .5, uv.y); float land = textureGrad(uMap, uv, dFdx(du), dFdy(du)).r;
  float lat = uv.y * 150.; float count = max(12., floor(cos((floor(lat) + .5) / 150. * 3.14159265 - 1.5707963) * 300.));
  vec2 cell = vec2(fract(uv.x * count), fract(lat)) - .5; float dotMask = smoothstep(.42, .2, length(cell));
  float field = fbm(p * 5. + uSeed); float fade = clamp(1.4 - fwidth(lat) * 1.6, 0., 1.);
  color = mix(uLow * (.7 + field * .6), uMid * (.35 + field * .8), land); h = land * .5 + field * .2; relief = .02; gloss = (1. - land) * .7;
  float coast = smoothstep(.1, .45, land) * smoothstep(.95, .55, land);
  float city = smoothstep(.62, .82, vnoise(p * 16. + uSeed)) * land, wave = .5 + .5 * sin(uTime * .8 - length(p - normalize(vec3(-.45, .6, .65))) * 9.);
  emit = uHigh * land * mix(.22, dotMask * .75, fade) + uLight * city * mix(.12, dotMask * 1.7, fade) * (.6 + .4 * wave) + uHigh * coast * .5;
  float grid = smoothstep(.985, 1., max(abs(sin(uv.x * 75.398)), abs(sin(uv.y * 37.699)))); emit += uHigh * grid * .07 * (1. - land);
#else
  // Circuit: a dark machine world whose hexagonal grid carries energy.
  vec2 g = vec2(atan(p.z, p.x) * 3.2, p.y * 4.6); float e = hexEdge(g * 1.65); float line = smoothstep(.055, .012, e);
  float load = fbm(p * 2.6 + vec3(0., uTime * .05, uSeed)); h = line * .2; relief = .02; gloss = .5;
  color = mix(uLow, uMid, load) * (.8 + .4 * vnoise(p * 30.)); emit = uLight * line * smoothstep(.42, .72, load) * 1.5 + uHigh * line * .16; emit *= smoothstep(1., .75, abs(p.y));
#endif
  vec3 nb = bump(n, h, relief);
  float key = dot(nb, uKey), day = smoothstep(-.12, .95, key);
  vec3 toCore = normalize(-vWorld); float back = max(dot(nb, toCore), 0.);
  float facing = 1. - max(dot(n, v), 0.), rim = pow(facing, 3.2);
  vec3 lit = color * (day * 1.55 + .035) + color * back * vec3(1., .78, .58) * .55;
  lit += gloss * pow(max(dot(reflect(-uKey, nb), v), 0.), 38.) * vec3(.9, .96, 1.) * .8;
  lit += emit * (1. + uGlow * .6) + uRim * rim * (.22 + day * .9 + back * .5) * (1. + uGlow * .5);
  gl_FragColor = vec4(lit, 1.);
  ${output}
}`;

export const airFragment = /* glsl */ `
precision highp float; uniform vec3 uColor, uKey; uniform float uStrength, uLimb; varying vec3 vNormalW; varying vec3 vWorld;
void main(){ vec3 n = normalize(vNormalW), v = normalize(cameraPosition - vWorld); float d = clamp(-dot(n, v) / uLimb, 0., 1.);
  float light = .16 + .84 * smoothstep(-.35, .8, dot(n, uKey)) + .3 * max(dot(n, normalize(-vWorld)), 0.);
  gl_FragColor = vec4(uColor * pow(d, 3.4) * light * uStrength, 1.); ${output} }`;

export const ringFragment = /* glsl */ `
precision highp float; uniform vec3 uColor, uTint; uniform float uInner, uOuter, uSeed, uOpacity; varying vec3 vLocal;
${noise}
void main(){ float r = length(vLocal.xy), t = (r - uInner) / (uOuter - uInner);
  float bands = fbm(vec3(t * 26., uSeed, 0.)) * .8 + fbm(vec3(t * 90., uSeed, 3.)) * .45; float gap = smoothstep(.0, .02, abs(t - .62)) ;
  float a = smoothstep(0., .06, t) * smoothstep(1., .82, t) * smoothstep(.3, .85, bands) * gap; vec3 c = mix(uColor, uTint, bands);
  gl_FragColor = vec4(c, a * uOpacity); ${output} }`;
export const localVertex = /* glsl */ `varying vec3 vLocal; varying vec2 vUv; void main(){ vLocal = position; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

/** Light running along a tube. */
export const flowFragment = /* glsl */ `
precision highp float; uniform vec3 uColor; uniform float uTime, uRepeat, uSpeed, uBase; varying vec2 vUv;
void main(){ float x = fract(vUv.x * uRepeat - uTime * uSpeed); float pulse = pow(x, 9.) * 2.6; gl_FragColor = vec4(uColor * (uBase + pulse), 1.); ${output} }`;

/** Hexagonal shield that answers the viewer's angle. */
export const shieldFragment = /* glsl */ `
precision highp float; uniform vec3 uColor; uniform float uTime, uGlow; varying vec3 vObject; varying vec3 vNormalW; varying vec3 vWorld;
${noise}
float hexEdge(vec2 p){ vec2 s = vec2(1., 1.7320508); vec2 a = mod(p, s) - s*.5, b = mod(p - s*.5, s) - s*.5; vec2 g = dot(a,a) < dot(b,b) ? a : b; g = abs(g); return .5 - max(dot(g, normalize(s)), g.x); }
void main(){ vec3 p = normalize(vObject), n = normalize(vNormalW), v = normalize(cameraPosition - vWorld);
  float e = hexEdge(vec2(atan(p.z, p.x) * 4., asin(clamp(p.y, -1., 1.)) * 4.6) * 1.35), line = smoothstep(.06, .015, e);
  float rim = pow(1. - abs(dot(n, v)), 2.4), sweep = smoothstep(.12, 0., abs(fract(p.y * .5 + .5 - uTime * .07) - .5)); float live = smoothstep(.45, .7, vnoise(p * 3. + uTime * .12));
  float a = line * (.12 + rim * .7 + sweep * .55 + live * .25) + rim * .16; a *= smoothstep(1., .82, abs(p.y));
  gl_FragColor = vec4(uColor * a * (1.1 + uGlow * .5), 1.); ${output} }`;

export const skyFragment = /* glsl */ `
precision highp float; varying vec3 vLocal;
${noise}
void main(){ vec3 d = normalize(vLocal);
  float veil = fbm(d * 1.6 + 3.1), fold = fbm(d * 3.2 + veil * 2.4 + 11.), wisps = ridge(d * 2.4 + fold * 1.1);
  vec3 c = mix(vec3(.0025, .0038, .0085), vec3(.007, .014, .034), smoothstep(.3, .75, veil));
  c += vec3(.03, .055, .12) * pow(smoothstep(.42, .9, fold), 2.) * .8;
  c += vec3(.07, .035, .13) * pow(smoothstep(.45, .95, fbm(d * 2.1 - 7.)), 2.5) * .9;
  c += vec3(.02, .085, .1) * pow(smoothstep(.5, .95, wisps), 3.) * .35;
  c *= 1. - .55 * smoothstep(.5, .75, fbm(d * 4. + 21.));
  vec3 g = d * 210.; vec3 id = floor(g); float s = hash31(id); vec3 o = fract(g) - .5; float star = smoothstep(.9965, 1., s) * smoothstep(.34, .0, length(o));
  c += star * mix(vec3(.65, .8, 1.), vec3(1., .86, .7), fract(s * 913.)) * (.35 + 1.3 * fract(s * 377.));
  gl_FragColor = vec4(c, 1.); }`;

export const starVertex = /* glsl */ `
uniform float uTime, uScale, uMax; attribute float aSize; attribute vec3 aColor; varying vec3 vColor; varying float vFade;
void main(){ float r = length(position.xz) + 1.; float a = uTime * .12 / (r * .35 + 1.); float c = cos(a), s = sin(a);
  vec3 p = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c);
  vec4 mv = modelViewMatrix * vec4(p, 1.); float d = -mv.z; float size = aSize * uScale / max(d, .1);
  vFade = smoothstep(.6, 5., d) * min(1., size * size); vColor = aColor; gl_PointSize = clamp(size, 1., uMax); gl_Position = projectionMatrix * mv; }`;
export const starFragment = /* glsl */ `
precision highp float; varying vec3 vColor; varying float vFade; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(0., 1. - d), 1.7) * vFade; gl_FragColor = vec4(vColor * a, 1.); ${output} }`;

export const dustVertex = /* glsl */ `
attribute vec4 aPlace; attribute vec4 aTint; varying vec2 vUv; varying vec4 vTint; varying float vFade;
void main(){ vUv = uv; vTint = aTint; vec4 mv = modelViewMatrix * vec4(aPlace.xyz, 1.); float s = sin(aTint.w * 6.28), c = cos(aTint.w * 6.28);
  vec2 q = position.xy * aPlace.w; mv.xy += vec2(q.x * c - q.y * s, q.x * s + q.y * c); vFade = smoothstep(7., 26., -mv.z); gl_Position = projectionMatrix * mv; }`;
export const dustFragment = /* glsl */ `
precision highp float; uniform sampler2D uMap; varying vec2 vUv; varying vec4 vTint; varying float vFade;
void main(){ float a = texture2D(uMap, vUv).r; gl_FragColor = vec4(vTint.rgb * a * vFade, 1.); ${output} }`;

export const glowFragment = /* glsl */ `
precision highp float; uniform vec3 uInner, uOuter; uniform float uPower; varying vec2 vUv;
void main(){ float d = length(vUv - .5) * 2.; float g = pow(max(0., 1. - d), uPower); gl_FragColor = vec4(mix(uOuter, uInner, g) * g, 1.); ${output} }`;

export const streakVertex = /* glsl */ `
uniform float uTravel, uWarp; attribute float aEnd; varying float vAlpha;
void main(){ vec3 p = position; float z = mod(p.z + uTravel, 80.) - 80.; vAlpha = uWarp * (1. - aEnd * .95) * smoothstep(-80., -45., z) * smoothstep(-1., -9., z);
  p.z = z - aEnd * (1.5 + 15. * uWarp); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
export const streakFragment = /* glsl */ `precision highp float; varying float vAlpha; void main(){ gl_FragColor = vec4(vec3(.62, .84, 1.) * vAlpha * .9, 1.); ${output} }`;
