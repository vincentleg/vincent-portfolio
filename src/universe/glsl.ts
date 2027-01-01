// Shader sources, written for this project. Planet maps are painted once on the GPU, then only sampled.
export const output = /* glsl */ `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
const noise = /* glsl */ `
float hash31(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec3 hash33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
// Value noise with its gradient, so terrain can erode where it is already steep.
vec4 noised(vec3 x){
  vec3 i = floor(x), w = fract(x), u = w*w*w*(w*(w*6.-15.)+10.), du = 30.*w*w*(w*(w-2.)+1.);
  float a = hash31(i), b = hash31(i+vec3(1,0,0)), c = hash31(i+vec3(0,1,0)), d = hash31(i+vec3(1,1,0)), e = hash31(i+vec3(0,0,1)), f = hash31(i+vec3(1,0,1)), g = hash31(i+vec3(0,1,1)), h = hash31(i+vec3(1,1,1));
  float k1 = b-a, k2 = c-a, k3 = e-a, k4 = a-b-c+d, k5 = a-c-e+g, k6 = a-b-e+f, k7 = -a+b+c-d+e-f-g+h;
  return vec4(a + k1*u.x + k2*u.y + k3*u.z + k4*u.x*u.y + k5*u.y*u.z + k6*u.z*u.x + k7*u.x*u.y*u.z, du * vec3(k1 + k4*u.y + k6*u.z + k7*u.y*u.z, k2 + k5*u.z + k4*u.x + k7*u.z*u.x, k3 + k6*u.x + k5*u.y + k7*u.x*u.y));
}
const mat3 TURN = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);
float fbm(vec3 p, int n){ float a = .5, s = 0.; for(int i = 0; i < 12; i++){ if(i >= n) break; s += a * noised(p).x; p = TURN * p * 2.03 + 1.7; a *= .5; } return s; }
float eroded(vec3 p, int n){ float a = .5, s = 0.; vec3 d = vec3(0.); for(int i = 0; i < 14; i++){ if(i >= n) break; vec4 v = noised(p); d += v.yzw * .55; s += a * v.x / (1. + dot(d, d) * .55); p = TURN * p * 2.01 + 3.1; a *= .52; } return s; }
float ridged(vec3 p, int n){ float a = .5, s = 0., w = 1.; for(int i = 0; i < 12; i++){ if(i >= n) break; float v = 1. - abs(noised(p).x * 2. - 1.); v *= v; s += a * v * w; w = clamp(v * 1.7, 0., 1.); p = TURN * p * 2.07 + 5.3; a *= .5; } return s; }
float craters(vec3 p){ vec3 i = floor(p), f = fract(p); float s = 0.; for(int x = -1; x <= 1; x++) for(int y = -1; y <= 1; y++) for(int z = -1; z <= 1; z++){ vec3 g = vec3(x, y, z), o = hash33(i + g); float r = .12 + .33 * o.x * o.x, d = length(g + o * .8 - f) / r; if(d < 1.7) s += (smoothstep(1., .35, d) * -1. + smoothstep(.62, 1., d) * smoothstep(1.65, 1., d) * .55) * r * 2.; } return s; }
vec2 cells(vec3 p){ vec3 i = floor(p), f = fract(p); float a = 9., b = 9.; for(int x = -1; x <= 1; x++) for(int y = -1; y <= 1; y++) for(int z = -1; z <= 1; z++){ vec3 g = vec3(x, y, z); float d = length(g + hash33(i + g) - f); if(d < a){ b = a; a = d; } else if(d < b) b = d; } return vec2(a, b); }
vec3 spinY(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
`;
const equirect = /* glsl */ `vec2 toMap(vec3 p){ return vec2(atan(p.z, -p.x) / 6.2831853 + .5, asin(clamp(p.y, -1., 1.)) / 3.14159265 + .5); }`;

// ---- Painting planet maps -------------------------------------------------------------------------------------------
export const paintVertex = /* glsl */ `varying vec2 vAt; void main(){ vAt = position.xy; gl_Position = vec4(position.xy, 0., 1.); }`;
/** KIND picks the geology. PASS 0 writes colour, PASS 1 the surface normal, PASS 2 gloss and emitted light. */
export const paintFragment = /* glsl */ `
precision highp float; varying vec2 vAt; uniform int uFace; uniform float uSeed, uSea, uRelief, uTexel; uniform vec3 uC0, uC1, uC2, uC3, uC4; uniform sampler2D uDay, uNight;
${noise} ${equirect}
vec3 facing(){ vec2 a = vAt; if(uFace == 0) return vec3(1., -a.y, -a.x); if(uFace == 1) return vec3(-1., -a.y, a.x); if(uFace == 2) return vec3(a.x, 1., a.y); if(uFace == 3) return vec3(a.x, -1., -a.y); if(uFace == 4) return vec3(a.x, -a.y, 1.); return vec3(-a.x, -a.y, -1.); }
float vines(vec3 p, float h){ return .5 + .5 * sin(dot(p, normalize(vec3(.8, .45, .3) + .6 * (noised(floor(p * 9.) + uSeed).yzw))) * 520.); }
vec4 gas(vec3 p){ // height, band, storm
  vec3 q = p; for(int i = 0; i < 5; i++){ float f = float(i); vec3 c = normalize(hash33(vec3(f * 7.1, uSeed, 3.)) * 2. - 1.); c.y *= .7; c = normalize(c); float d = length((q - c) * vec3(1., 2.1, 1.)), r = .12 + .16 * hash31(vec3(f, uSeed, 9.)); q = mix(q, spinY(q - c, 5. * exp(-d * d / (r * r))) + c, step(d, r * 3.)); }
  vec3 s = vec3(q.x, q.y * 1., q.z) * 2.; float w = fbm(s * vec3(1.4, 5., 1.4) + uSeed, 6) - .5; float w2 = fbm(s * vec3(3., 13., 3.) + w * 3. + uSeed, 7) - .5; float lat = q.y + w * .1 + w2 * .035;
  float band = fbm(vec3(lat * 7.5, uSeed, 1.), 5), fine = fbm(vec3(q.x * 2.4, lat * 46., q.z * 2.4) + w2 * 5., 7);
  return vec4(band * .72 + fine * .32, band, w2, fine); }
#ifdef PLATES
// Armour: x = distance to the seam, y = which plate, z = distance to the panel lines inside it, w = region, so that each metal covers whole areas.
vec4 plates(vec3 p){ vec3 q = p * vec3(3.1, 4.3, 3.1) + uSeed, i = floor(q), f = fract(q), own = vec3(0.); float a = 9., b = 9.; for(int x = -1; x <= 1; x++) for(int y = -1; y <= 1; y++) for(int z = -1; z <= 1; z++){ vec3 g = vec3(x, y, z), o = .2 + .6 * hash33(i + g); float d = length(g + o - f); if(d < a){ b = a; a = d; own = i + g; } else if(d < b) b = d; }
  float id = hash31(own + 4.7); vec3 way = normalize(hash33(own + 9.) - .5), side = normalize(cross(way, p)); float one = abs(fract(dot(p, way) * 6.5 + id) - .5), two = abs(fract(dot(p, side) * 4. + id * 3.) - .5) + step(.5, hash31(own + 2.)) * .5; return vec4(b - a, id, min(one / 6.5, two / 4.), noised(own * .42 + 3.).x * .75 + id * .25); }
#endif
float height(vec3 p){
#ifdef PLATES
  vec4 a = plates(p); return .3 + smoothstep(.008, .05, a.x) * .16 + a.y * .03 + smoothstep(.0, .004, a.z) * .03;
#elif KIND == 0
  vec2 uv = toMap(p); return dot(textureLod(uDay, uv, 0.).rgb, vec3(.4, .5, .1)) * .5;
#elif KIND == 1
  vec3 q = p * 1.55 + uSeed; vec3 w = vec3(fbm(q + 4.1, 5), fbm(q + 9.7, 5), fbm(q + 1.3, 5)) - .5; float base = fbm(q + w * 1.5, 7), mount = ridged(p * 3.6 + w * 1.3 + uSeed, 9), rough = eroded(p * 7. + uSeed, 10);
  return base * .74 + mount * .3 * smoothstep(.42, .62, base) + rough * .2;
#elif KIND == 2
  vec3 q = p * 1.7 + uSeed; vec3 w = vec3(fbm(q, 5), fbm(q + 7., 5), fbm(q + 13., 5)) - .5; float base = eroded(q * 1.25 + w * 1.4, 11), canyon = pow(ridged(q * 1.15 + w * 1.6 + 2., 6), 2.2);
  return base * .95 - canyon * .38 + craters(p * 5.2 + uSeed) * .075 + craters(p * 13. + uSeed) * .035 + .16;
#elif KIND == 3
  vec3 q = p * 1.9 + uSeed; vec3 w = vec3(fbm(q, 5), fbm(q + 7., 5), fbm(q + 13., 5)) - .5; vec2 c = cells(p * 2.7 + w * 1.1 + uSeed), c2 = cells(p * 7.5 + w * 1.7 + uSeed);
  return .52 - smoothstep(.09, .0, c.y - c.x) * .2 - smoothstep(.07, .0, c2.y - c2.x) * .07 + (eroded(p * 5. + uSeed, 10) - .3) * .42 + craters(p * 9. + uSeed) * .03;
#elif KIND == 4
  return gas(p).x * .12;
#else
  vec3 q = p * 1.6 + uSeed; vec3 w = vec3(fbm(q, 5), fbm(q + 7., 5), fbm(q + 13., 5)) - .5; return eroded(q * 1.5 + w * 1.2, 11) * .85 + ridged(p * 4.2 + w + uSeed, 8) * .22;
#endif
}
float lights(vec3 p, float land, float scale){ vec3 q = p * scale; float towns = smoothstep(.52, .8, fbm(p * 5.5 + uSeed + 31., 5)); vec2 c = cells(q); vec2 r = cells(p * scale * .3 + 5.); float road = smoothstep(.045, .0, r.y - r.x) * .55; float town = smoothstep(.3, .02, c.x) * (.35 + hash31(floor(q)) * .9); float grain = .45 + .8 * hash31(floor(p * scale * 9.)); return land * clamp((town * towns * 1.5 + road * smoothstep(.36, .62, towns + .28)) * grain, 0., 1.); }
void main(){
  vec3 p = normalize(facing()); float h = height(p); float lat = abs(p.y);
#if KIND == 0
  vec2 uv = toMap(p); vec3 day = pow(textureLod(uDay, uv, 0.).rgb, vec3(2.2)); float water = smoothstep(.0, .05, day.b - max(day.r, day.g) * .98) * smoothstep(.55, .3, day.r); float land = 1. - water;
#elif KIND == 1 || KIND == 5
  float land = smoothstep(uSea - .004, uSea + .006, h);
#else
  float land = 1.;
#endif
#if PASS != 1
  vec3 c; float gloss = 0.; float vary = fbm(p * 9. + uSeed + 3., 7);
  #if KIND == 0
    c = mix(day * vec3(.62, .82, 1.05) + vec3(.001, .006, .016), day * 1.06, land); gloss = water;
  #elif KIND == 1
    float up = (h - uSea) / max(.001, 1. - uSea); float shelf = smoothstep(uSea - .13, uSea, h); c = mix(uC0, mix(uC0, uC1, .75), shelf * shelf);
    vec3 ground = mix(uC1, uC2, smoothstep(.0, .2, up + (vary - .5) * .34)); ground = mix(ground, uC3, smoothstep(.17, .42, up + (vary - .5) * .24)); ground = mix(ground, uC4, smoothstep(.4, .62, up + (vary - .5) * .12)); ground *= .72 + .56 * vary;
    #ifdef VINES
      float slope = smoothstep(.02, .1, up) * smoothstep(.4, .25, up), parcel = noised(p * 22. + uSeed).x; ground = mix(ground, ground * mix(vec3(.55, .62, .4), vec3(1.35, 1.12, .7), vines(p, h)) * (.7 + parcel * .6), slope * .55);
    #endif
    float ice = smoothstep(.86, .95, lat + (vary - .5) * .16); ground = mix(ground, uC4, ice); c = mix(c, ground, land); gloss = (1. - land) * (1. - ice * .8);
  #elif KIND == 2
    c = mix(uC0, uC1, smoothstep(.18, .4, h)); c = mix(c, uC2, smoothstep(.36, .52, h + (vary - .5) * .2)); c = mix(c, uC3, smoothstep(.5, .72, h + (vary - .5) * .15)); float strata = .5 + .5 * sin(h * 190. + vary * 9.); c *= .8 + .2 * strata + (vary - .5) * .55; float dune = .5 + .5 * sin(dot(p, vec3(140., 60., 90.)) + fbm(p * 12., 4) * 26.); c *= mix(1., .86 + .2 * dune, smoothstep(.42, .36, h)); c = mix(c, uC4, smoothstep(.93, .97, lat + (vary - .5) * .12));
  #elif KIND == 3
    c = mix(uC0, uC1, smoothstep(.22, .42, h)); c = mix(c, uC2, smoothstep(.38, .58, h + (vary - .5) * .16)); c = mix(c, uC4, smoothstep(.5, .68, h + (vary - .5) * .26)); c = mix(c, uC3, smoothstep(.56, .76, fbm(p * 2.6 + uSeed + 8., 6)) * .55); c *= .8 + vary * .42; gloss = .22;
  #elif KIND == 4
    vec4 g = gas(p); float k = clamp((g.x - .32) * 1.75, 0., 1.); c = mix(uC0, uC1, smoothstep(.0, .3, k)); c = mix(c, uC2, smoothstep(.24, .5, k)); c = mix(c, uC3, smoothstep(.46, .72, k)); c = mix(c, uC4, smoothstep(.7, .95, k + g.z * .5)); c *= .86 + g.w * .3; c = mix(c, uC1, smoothstep(.72, .98, lat) * .6);
  #else
    #ifdef PLATES
    // Lacquered red first, gold next, bare titanium for the rest; the brushing follows each plate.
    vec4 a = plates(p); vec3 way = normalize(hash33(vec3(a.y * 91., 3., 7.)) - .5); float brushed = noised(vec3(dot(p, way) * 420., a.y * 60., 1.)).x, seam = smoothstep(.008, .03, a.x), worn = fbm(p * 26. + uSeed, 5), red = step(a.w, .53), gold = step(.53, a.w) * step(a.w, .66);
    c = mix(mix(uC3, uC2, gold), uC1, red); c *= mix(.5 + .36 * brushed, .8 + .12 * brushed, red) * (.72 + .5 * a.y); c *= .62 + .62 * vary; c = mix(c, uC3 * .55, smoothstep(.56, .7, worn) * smoothstep(.1, .03, a.x) * .7); c *= mix(.42, 1., smoothstep(.0006, .003, a.z)); c = mix(uC0, c, seam); gloss = seam * (.5 + .35 * brushed) * smoothstep(.85, .45, worn);
    #else
    float up = (h - uSea) / max(.001, 1. - uSea); vec3 ground = mix(uC1, uC2, smoothstep(.02, .28, up + (vary - .5) * .3)); ground = mix(ground, uC3, smoothstep(.25, .5, up + (vary - .5) * .22)); ground = mix(ground, uC4, smoothstep(.46, .66, up)); vec3 plots = floor(p * 46.) ; ground *= mix(1., .72 + .55 * hash31(plots), smoothstep(.34, .06, up) * .5) * (.74 + .52 * vary); c = mix(mix(uC0, uC1, .4 * smoothstep(uSea - .1, uSea, h)), ground, land); gloss = 1. - land;
    #endif
  #endif
  #if PASS == 0
  gl_FragColor = vec4(sqrt(max(c, 0.)), 1.);
  #endif
#endif
#if PASS == 1
  vec3 t = normalize(cross(abs(p.y) < .95 ? vec3(0., 1., 0.) : vec3(1., 0., 0.), p)), b = cross(p, t); float e = uTexel * 1.4; float dx = height(normalize(p + t * e)) - h, dy = height(normalize(p + b * e)) - h;
  vec3 n = normalize(p - (t * dx + b * dy) / e * uRelief * mix(.06, 1., land)); gl_FragColor = vec4(n * .5 + .5, 1.);
#elif PASS == 2
  float glow = 0.;
  #if KIND == 0
    glow = min(1., pow(max(textureLod(uNight, uv, 0.).r - .1, 0.) / .9, 1.25) * 1.5) * smoothstep(-.86, -.78, p.y);
  #elif KIND == 1
    glow = lights(p, land, 26.) * smoothstep(.9, .7, lat);
    #ifdef VEINS
      vec3 q = p * 2.2 + uSeed; float v = 1. - abs(noised(q * 1.6 + (fbm(q * 2., 6) - .5) * 2.4).x * 2. - 1.); glow = pow(v, 26.) * land + .3 * glow;
    #endif
  #elif KIND == 2
    glow = lights(p, 1., 20.) * .6;
    #ifdef SCRIPT
      // Ideas as places, and the threads between them.
      vec3 q = p + (fbm(p * 3. + uSeed, 4) - .5) * .12; vec2 net = cells(q * 3.6 + uSeed), fine = cells(q * 9. + uSeed); float thread = smoothstep(.02, .0, net.y - net.x), branch = smoothstep(.022, .0, fine.y - fine.x) * smoothstep(.45, .62, fbm(p * 3. + uSeed + 11., 5)); glow = clamp(thread * .75 + branch * .4 + smoothstep(.13, .02, net.x) * 1.1 + smoothstep(.07, .02, fine.x) * .4, 0., 1.);
    #endif
  #elif KIND == 3
    glow = smoothstep(.36, .2, h);
  #elif defined(PLATES)
    vec4 seams = plates(p); glow = smoothstep(.02, .002, seams.x) * (.12 + 1. * smoothstep(.36, .66, fbm(p * 2.4 + uSeed + 9., 5)));
  #elif KIND == 5
    vec3 q = p; vec2 net = cells(p * 5. + uSeed), local = cells(p * 15. + uSeed); float trunk = smoothstep(.013, .0, net.y - net.x), feeder = smoothstep(.018, .0, local.y - local.x), busy = smoothstep(.34, .62, fbm(p * 3.2 + uSeed + 40., 5)); glow = land * clamp((trunk * .8 + feeder * .3 + lights(p, land, 34.) * 1.1 + smoothstep(.075, .015, net.x)) * (.15 + busy), 0., 1.);
  #endif
  gl_FragColor = vec4(gloss, glow, 0., 1.);
#endif
}`;
/** One shared weather map: r = cyclones, g = high streaks, b = deep mist. */
export const weatherFragment = /* glsl */ `
precision highp float; varying vec2 vAt; uniform int uFace; ${noise}
vec3 facing(){ vec2 a = vAt; if(uFace == 0) return vec3(1., -a.y, -a.x); if(uFace == 1) return vec3(-1., -a.y, a.x); if(uFace == 2) return vec3(a.x, 1., a.y); if(uFace == 3) return vec3(a.x, -1., -a.y); if(uFace == 4) return vec3(a.x, -a.y, 1.); return vec3(-a.x, -a.y, -1.); }
void main(){ vec3 p = normalize(facing()), q = p;
  for(int i = 0; i < 9; i++){ float f = float(i); vec3 c = normalize(hash33(vec3(f * 3.7, 2.2, 8.1)) * 2. - 1.); c.y = sign(c.y) * (.28 + abs(c.y) * .5); c = normalize(c); float r = .16 + .2 * hash31(vec3(f, 4., 1.)), d = length(q - c); float a = sign(c.y) * 2.3 * exp(-d * d / (r * r) * 1.7); vec3 u = q; q = u * cos(a) + cross(c, u) * sin(a) + c * dot(c, u) * (1. - cos(a)); }
  vec3 w = vec3(fbm(q * 2.4, 6), fbm(q * 2.4 + 5., 6), fbm(q * 2.4 + 9., 6)) - .5; float body = fbm(q * 3.1 + w * 1.7, 9), wisps = fbm(q * vec3(7., 11., 7.) + w * 4., 8); float belt = .5 + .5 * cos(p.y * 9.); float r = smoothstep(.5 - belt * .05, .76, body * .68 + wisps * .4) * (.35 + 1.05 * wisps);
  float g = smoothstep(.5, .82, fbm(vec3(p.x * 2., p.y * 9., p.z * 2.) + w * 2.2, 9)) * .8; vec3 m = p * 1.9 + 14.; float m1 = fbm(m, 7), m2 = fbm(m + m1 * 2.6, 9); float b = smoothstep(.34, .74, m2);
  gl_FragColor = vec4(clamp(r, 0., 1.), g, b, 1.); }`;

// ---- Planets as seen ------------------------------------------------------------------------------------------------
export const bodyVertex = /* glsl */ `
varying vec3 vObject, vWorld, vNormalW; varying vec3 vCentre; varying float vRadius;
void main(){ vObject = normalize(position); vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz; vCentre = modelMatrix[3].xyz; vRadius = length(modelMatrix[0].xyz); vNormalW = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
export const bodyFragment = /* glsl */ `
precision highp float; varying vec3 vObject, vWorld, vNormalW, vCentre; varying float vRadius;
uniform samplerCube uColor, uNormal, uExtra, uWeather; uniform vec3 uCloudMask; uniform float uClouds, uCloudTurn, uHaze, uNight, uAlways, uDetail, uTime, uShown; uniform vec3 uCloudTint, uAir, uLight, uKey; uniform mat3 uTurn; uniform vec4 uRing; uniform vec3 uRingNormal;
float hash31(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(hash31(i), hash31(i+vec3(1,0,0)), f.x), mix(hash31(i+vec3(0,1,0)), hash31(i+vec3(1,1,0)), f.x), f.y), mix(mix(hash31(i+vec3(0,0,1)), hash31(i+vec3(1,0,1)), f.x), mix(hash31(i+vec3(0,1,1)), hash31(i+vec3(1,1,1)), f.x), f.y), f.z); }
vec3 about(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
void main(){
  vec3 p = normalize(vObject), g = normalize(vNormalW), v = normalize(cameraPosition - vWorld); vec4 base = textureCube(uColor, p), relief = textureCube(uNormal, p);
  vec3 color = base.rgb * base.rgb, n = normalize(uTurn * (relief.rgb * 2. - 1.)); vec2 extra = textureCube(uExtra, p).rg; float gloss = extra.r;
  #ifdef DETAIL
    float grain = vnoise(p * 210.) * .6 + vnoise(p * 520.) * .4; color *= mix(1., .74 + grain * .52, uDetail * (1. - gloss));
  #endif
  vec3 sunLocal = uKey * uTurn; float sun = dot(g, uKey), lit = max(dot(n, uKey), 0.) * smoothstep(-.06, .16, sun);
  // Clouds sit slightly above the ground: they shift with the view and shade what is below.
  vec3 viewLocal = v * uTurn; vec3 cp = about(normalize(p + viewLocal * .006), uCloudTurn); float cloud = clamp(dot(textureCube(uWeather, cp).rgb, uCloudMask) * uClouds, 0., 1.); float shade = clamp(dot(textureCube(uWeather, about(normalize(p + sunLocal * .02), uCloudTurn)).rgb, uCloudMask) * uClouds, 0., 1.);
  float ringShade = 1.;
  if(uRing.x > 0.){ float along = dot(uKey, uRingNormal); vec3 from = (vWorld - vCentre) / vRadius; float t = -dot(from, uRingNormal) / along; float r = length(from + uKey * t); if(t > 0.) ringShade = 1. - uRing.z * smoothstep(uRing.x, uRing.x + .05, r) * smoothstep(uRing.y, uRing.y - .05, r) * (.6 + .4 * sin(r * 60.)); }
  vec3 warm = mix(vec3(1., .46, .22), vec3(1., .965, .92), smoothstep(-.02, .34, sun)); vec3 daylight = warm * 2.5 * ringShade;
  vec3 half1 = normalize(uKey + v); float spark = pow(max(dot(normalize(mix(g, n, .3)), half1), 0.), 90.) * 1.5 + pow(max(dot(g, half1), 0.), 14.) * .1;
  vec3 ground = color * daylight * lit * (1. - shade * .62) + gloss * spark * daylight * .55 * smoothstep(0., .2, sun) * (1. - cloud);
  float night = 1. - smoothstep(-.16, .1, sun); float relief2 = clamp(cloud - shade, -.5, .5);
  vec3 emit = uLight * extra.g * (night * uNight + uAlways) * (1. - cloud * .75);
  vec3 cover = uCloudTint * daylight * .82 * (max(sun, 0.) * .85 + .15 * smoothstep(-.12, .2, sun)) * (1. + relief2 * .9); vec3 c = mix(ground + emit, cover, cloud * .93);
  // Air seen edge-on gathers light; at the terminator it reddens.
  float path = 1. / (max(dot(g, v), 0.) + .11), haze = 1. - exp(-uHaze * path * .16); vec3 airLight = mix(uAir * vec3(1.25, .72, .55), uAir, smoothstep(-.05, .32, sun)) * smoothstep(-.2, .55, sun);
  c = mix(c, airLight * 1.25, haze * .86) + color * .008; gl_FragColor = vec4(c * uShown, 1.); ${output}
}`;
/** Light scattered by a thin shell: density falls with the altitude of the ray's closest approach. */
export const airFragment = /* glsl */ `
precision highp float; float dot2(float v){ return v * v; }  varying vec3 vWorld, vCentre; varying float vRadius; uniform vec3 uAir, uKey, uAxis; uniform float uThick, uStrength, uShown, uAurora, uTime;
void main(){ vec3 ro = cameraPosition - vCentre, rd = normalize(vWorld - cameraPosition); float b = dot(ro, rd), body = vRadius; float h = sqrt(max(dot(ro, ro) - b * b, 0.)) / body, alt = max(h - 1., 0.) / uThick; vec3 n = normalize(ro - rd * b);
  float dens = exp(-alt * 6.2) * smoothstep(1., .55, alt) + exp(-alt * 22.) * .75; float s = dot(n, uKey), light = smoothstep(-.3, .5, s); float forward = pow(max(dot(rd, uKey), 0.), 10.) * 1.6 + 1.;
  vec3 tint = mix(uAir * vec3(1.6, .62, .38), uAir, smoothstep(-.18, .3, s)); // A faint, cooler airglow floats above the bright layer, as it does over a real limb.
  vec3 glow = mix(uAir, vec3(.62, .8, 1.), .45) * exp(-dot2((alt - .3) * 9.)) * .085 * smoothstep(-.55, .3, s);
  // With the star behind the world, its whole edge lights up, brightest where the star will rise.
  float back = pow(max(dot(rd, uKey), 0.), 26.) * exp(-alt * 13.) * smoothstep(.12, -.05, s); vec3 rimlight = mix(uAir, vec3(1., .78, .56), pow(max(dot(rd, uKey), 0.), 90.)) * back * 1.5;
  vec3 aurora = vec3(0.); if(uAurora > 0.){ float oval = exp(-dot2((abs(dot(n, uAxis)) - .9) * 10.)), curtain = .72 + .18 * sin(dot(n, vec3(9., 3., 7.)) + uTime * .16) + .07 * sin(dot(n, vec3(-90., 31., 120.)) - uTime * .34); aurora = mix(vec3(.12, 1., .5), vec3(.6, .3, 1.), smoothstep(.1, .55, alt)) * exp(-dot2((alt - .2) * 4.6)) * oval * curtain * smoothstep(.4, -.25, s) * uAurora; }
  gl_FragColor = vec4(((tint * dens * light * forward + glow) * uStrength + aurora + rimlight) * uShown, 1.); ${output} }`;
export const ringFragment = /* glsl */ `
precision highp float; varying vec3 vWorld, vCentre; varying float vRadius; varying vec3 vLocal; uniform vec3 uA, uB, uKey; uniform float uInner, uOuter, uSeed, uOpacity, uShown, uGrain; ${noise}
void main(){ float r = length(vLocal.xy), t = (r - uInner) / (uOuter - uInner); if(t < 0. || t > 1.) discard; float wide = fbm(vec3(t * 9., uSeed, 0.), 4), fine = fbm(vec3(t * 70., uSeed, 3.), 5), dust = mix(1., smoothstep(.42, .72, fbm(vec3(vLocal.xy * 26., uSeed), 5)) * 2.2, uGrain);
  float a = smoothstep(0., .05, t) * smoothstep(1., .9, t) * smoothstep(.22, .72, wide * .6 + fine * .62) * smoothstep(.0, .025, abs(t - .64)) * dust;
  vec3 from = (vWorld - vCentre) / vRadius; float along = dot(from, uKey), away = length(from - uKey * along); float shadow = along < 0. ? smoothstep(.96, 1.05, away) : 1.; vec3 v = normalize(cameraPosition - vWorld); float back = pow(max(dot(-v, uKey), 0.), 4.) * 1.4;
  gl_FragColor = vec4(mix(uA, uB, fine) * (1.15 + back) * (shadow * .97 + .03), clamp(a, 0., 1.) * uOpacity * uShown); ${output} }`;
export const ringVertex = /* glsl */ `varying vec3 vWorld, vCentre, vLocal; varying float vRadius; void main(){ vLocal = position; vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz; vCentre = modelMatrix[3].xyz; vRadius = length(modelMatrix[0].xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;

export const localVertex = /* glsl */ `varying vec3 vLocal; varying vec2 vUv; void main(){ vLocal = position; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
export const flowFragment = /* glsl */ `
precision highp float; uniform vec3 uColor; uniform float uTime, uRepeat, uSpeed, uBase; varying vec2 vUv;
void main(){ float x = fract(vUv.x * uRepeat - uTime * uSpeed); gl_FragColor = vec4(uColor * (uBase + pow(max(x, 0.), 9.) * 2.2), 1.); ${output} }`;

// ---- Space ----------------------------------------------------------------------------------------------------------
export const skyFragment = /* glsl */ `
precision highp float; varying vec3 vLocal; uniform sampler2D uMap; uniform samplerCube uNebula; uniform float uGain, uReady, uMist, uDim; uniform vec3 uHueA, uHueB, uShift; ${equirect}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec3 d = normalize(vLocal); d = mat3(.82, -.31, .48, .22, .94, .24, -.53, -.09, .84) * d; vec2 uv = toMap(normalize(d)); vec2 du = vec2(fract(uv.x + .5) - .5, uv.y); vec3 s = textureGrad(uMap, uv, dFdx(du), dFdy(du)).rgb; vec3 c = pow(s, vec3(3.)) * uGain * uReady; c = mix(vec3(dot(c, vec3(.3, .55, .15))), c, .62) * vec3(.86, .97, 1.2);
  c = max(c - .0055, 0.) + vec3(.0012, .0019, .0038); vec3 g = textureCube(uNebula, normalize(vLocal)).rgb; g *= g; c *= 1. - g.b * .8 * uMist; c += (uHueA * g.r + uHueB * g.g) * uMist;
  // A nearer bank of gas slides across the far one as the ship moves; its dark lanes give the depth.
  vec3 near = normalize(vLocal + uShift); vec3 g2 = textureCube(uNebula, normalize(vec3(near.z, -near.y * .8 + near.x * .35, -near.x))).rgb; g2 *= g2; c *= 1. - g2.b * .55 * uMist; c += (uHueB * g2.r * .55 + uHueA * g2.g * .7) * uMist * (1. - g.b * .5); c *= uDim; c += (hash(gl_FragCoord.xy) - .5) * .0016; gl_FragColor = vec4(max(c, 0.), 1.); ${output} }`;
export const farStarVertex = /* glsl */ `attribute float aSize; attribute vec3 aColor; uniform float uPixel, uTime, uDim; varying vec3 vColor; void main(){ float own = fract(sin(dot(position, vec3(12.9, 78.2, 37.7))) * 43758.5); vColor = aColor * uDim * (1. + .16 * step(.55, own) * sin(uTime * (.6 + own * 1.7) + own * 90.)); vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; gl_Position.z = p.w * .99999; gl_PointSize = aSize * uPixel; }`;
export const starVertex = /* glsl */ `
uniform float uTime, uScale, uMax; attribute float aSize; attribute vec3 aColor; varying vec3 vColor; varying float vFade;
void main(){ float r = length(position.xz) + 1.; float a = uTime * .05 / (r * .35 + 1.); float c = cos(a), s = sin(a); vec3 p = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c);
  vec4 mv = modelViewMatrix * vec4(p, 1.); float d = -mv.z; float size = aSize * uScale / max(d, .1); vFade = smoothstep(.6, 6., d) * min(1., size * size); vColor = aColor; gl_PointSize = clamp(size, 1., uMax); gl_Position = projectionMatrix * mv; }`;
export const starFragment = /* glsl */ `precision highp float; uniform float uGain; varying vec3 vColor; varying float vFade; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vColor * pow(max(0., 1. - d), 1.7) * vFade * uGain, 1.); ${output} }`;
export const farStarFragment = /* glsl */ `precision highp float; varying vec3 vColor; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vColor * pow(max(0., 1. - d), 1.4), 1.); ${output} }`;
export const dustVertex = /* glsl */ `
attribute vec4 aPlace; attribute vec4 aTint; varying vec2 vUv; varying vec4 vTint; varying float vFade;
void main(){ vUv = uv; vTint = aTint; vec4 mv = modelViewMatrix * vec4(aPlace.xyz, 1.); float s = sin(aTint.w * 6.28), c = cos(aTint.w * 6.28); vec2 q = position.xy * aPlace.w; mv.xy += vec2(q.x * c - q.y * s, q.x * s + q.y * c); vFade = smoothstep(7., 30., -mv.z); gl_Position = projectionMatrix * mv; }`;
export const dustFragment = /* glsl */ `precision highp float; uniform sampler2D uMap; uniform float uGain; varying vec2 vUv; varying vec4 vTint; varying float vFade; void main(){ gl_FragColor = vec4(vTint.rgb * texture2D(uMap, vUv).r * vFade * uGain, 1.); ${output} }`;
export const glowFragment = /* glsl */ `precision highp float; uniform vec3 uInner, uOuter; uniform float uPower, uGain; varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; float g = pow(max(0., 1. - d), uPower); gl_FragColor = vec4(mix(uOuter, uInner, g) * g * uGain, 1.); ${output} }`;
/** Dust passing the hull. It lies along the ship's velocity, so it reads as speed from any camera. */
/** Stars passing close by: each is a ribbon along the course, with real depth, so it streams correctly from any camera. */
export const streakVertex = /* glsl */ `attribute vec4 aStar; attribute vec3 aHue; uniform float uTravel, uSpeed, uLength, uPixel; varying float vAlong, vAcross, vAlpha; varying vec3 vHue;
void main(){ float span = 90., z = mod(aStar.z + uTravel, span) - span * .62, len = uLength * (.5 + aStar.w); vec3 p = vec3(aStar.xy, z - (1. - position.x) * len); vec4 mv = modelViewMatrix * vec4(p, 1.); vec3 axis = normalize(mat3(modelViewMatrix) * vec3(0., 0., 1.)), across = normalize(cross(axis, normalize(mv.xyz) + 1e-5)); float wide = max(.004 + .012 * aStar.w * aStar.w, -mv.z * uPixel * .7); mv.xyz += across * position.y * wide; vAlong = position.x; vAcross = position.y * 2.; float d = length(mv.xyz); vAlpha = smoothstep(-span * .62, -span * .3, z) * smoothstep(span * .38, span * .2, z) * smoothstep(.25, 1.6, d) * smoothstep(.04, .3, length(aStar.xy) / length(p)) * uSpeed * .8 * (.25 + aStar.w); vHue = aHue; gl_Position = projectionMatrix * mv; }`;
export const streakFragment = /* glsl */ `precision highp float; varying float vAlong, vAcross, vAlpha; varying vec3 vHue; void main(){ float a = (1. - vAcross * vAcross) * smoothstep(0., .75, vAlong) * smoothstep(1., .93, vAlong); gl_FragColor = vec4(vHue * a * vAlpha, 1.); ${output} }`;
/** A few stars near enough to slide against the others when the ship moves. */
export const driftVertex = /* glsl */ `attribute float aSize; attribute vec3 aColor; uniform vec3 uFrom; uniform float uPixel; varying vec3 vColor; void main(){ vec3 p = mod(position - uFrom, 70.) - 35.; float d = length(p); vColor = aColor * smoothstep(35., 20., d) * smoothstep(1.5, 6., d); gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(p, 1.); gl_PointSize = clamp(aSize * 16. / d, 1., 3.2) * uPixel; }`;
/** Dust near the camera: the box it lives in travels with the visitor and wraps around, so it never runs out. */
export const moteVertex = /* glsl */ `attribute float aKind; uniform vec3 uFrom; uniform float uSpan, uPixel, uTime; varying float vLight; varying float vKind; void main(){ vec3 p = mod(position * uSpan - uFrom + .03 * vec3(sin(uTime * .21 + aKind * 40.), cos(uTime * .17 + aKind * 23.), 0.), uSpan) - uSpan * .5; vec4 mv = viewMatrix * vec4(cameraPosition + p, 1.); float d = length(p); vKind = aKind; vLight = smoothstep(uSpan * .5, uSpan * .2, d) * smoothstep(.05, .22, d) * (.35 + .65 * fract(aKind * 7.3)); gl_Position = projectionMatrix * mv; gl_PointSize = clamp((.35 + aKind * aKind * 1.4) / d, 1., 9.) * uPixel; }`;
export const moteFragment = /* glsl */ `precision highp float; uniform float uGain; varying float vLight, vKind; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(vec3(.62, .78, 1.), vec3(1., .86, .66), step(.72, vKind)) * pow(max(0., 1. - d), 2.) * vLight * uGain, 1.); ${output} }`;
export const meteorFragment = /* glsl */ `precision highp float; float dot2(float v){ return v * v; }  varying vec2 vUv; uniform float uGain; uniform vec3 uColor; void main(){ float y = abs(vUv.y - .5) * 2., x = vUv.x, w = mix(.08, 1., pow(x, 1.6)); float body = dot2(max(0., 1. - y / w)) * pow(x, 2.6) * smoothstep(1., .985, x); float head = exp(-dot2(length(vec2((x - .975) * 26., y * 1.1))) * 3.); gl_FragColor = vec4((uColor * body + vec3(1., .97, .9) * head * 1.6) * uGain, 1.); ${output} }`;
export const cometFragment = /* glsl */ `precision highp float; float dot2(float v){ return v * v; }  varying vec2 vUv; uniform float uTime; void main(){ vec2 p = vec2(vUv.x, vUv.y - .5); float x = 1. - p.x; float dust = exp(-dot2((p.y - x * x * .3) / (.012 + x * .13))) * exp(-x * 3.4), ion = exp(-dot2(p.y / (.005 + x * .022))) * exp(-x * 2.3) * (.8 + .2 * sin(x * 40. - uTime * .6)); float head = exp(-length(vec2(x - .012, p.y)) * 90.) * 1.8; float edge = smoothstep(0., .1, vUv.x) * smoothstep(.5, .38, abs(p.y)); gl_FragColor = vec4((vec3(1., .86, .66) * dust * .34 + vec3(.45, .72, 1.) * ion * .5 + vec3(.95, .98, 1.) * head) * edge * .8, 1.); ${output} }`;
/** The jump, drawn on a sphere around the ship: filaments on the wall of a tunnel that narrows to one point. */
export const tunnelFragment = /* glsl */ `precision highp float; varying vec3 vLocal; uniform float uTime, uGain; uniform vec3 uTint;
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
void main(){ vec3 d = normalize(vLocal); float rho = max(length(d.xy), .002), z = -d.z, a = atan(d.y, d.x) / 6.2831853 + .5, L = z / rho; vec3 c = vec3(0.);
  for(int i = 0; i < 3; i++){ float k = float(i), cells = 90. + k * 70., id = floor(a * cells), f = abs(fract(a * cells) - .5) * 2., s = h(vec2(id, k)); float run = L * (.16 + .1 * s) + uTime * (1.1 + s * 1.3) + s * 40.; float seg = fract(run), on = step(.52, h(vec2(id + floor(run) * 7., k + 3.))); float body = smoothstep(0., .7, seg) * smoothstep(1., .9, seg), thin = pow(max(0., 1. - f), 2.6); vec3 hue = mix(vec3(.4, .62, 1.), s > .86 ? vec3(1., .82, .6) : vec3(.72, .9, 1.), h(vec2(id, 9.))); c += hue * body * thin * on * (.55 - k * .1); }
  // Slow veils of gas between the filaments: the seam at the back of the angle is hidden by mirroring.
  float m = abs(a - .5) * 2.; float veil = n(vec2(m * 7., L * .22 + uTime * .7)) * n(vec2(m * 17. + 4., L * .12 + uTime * .45)); c += mix(vec3(.1, .16, .42), uTint * .55, veil) * veil * 1.1;
  float ripple = pow(.5 + .5 * sin(L * 1.4 + uTime * 5.), 10.) * .1; c += vec3(.5, .75, 1.) * ripple; float throat = pow(max(z, 0.), 2600.) * .5 + pow(max(z, 0.), 90.) * .035; c = c * smoothstep(.015, .34, rho) * smoothstep(-6., 1., L) + vec3(.78, .9, 1.) * throat; gl_FragColor = vec4(c * uGain, 1.); ${output} }`;
/** Space itself gives way as the ship jumps: a pull towards the vanishing point, one travelling ripple, a trace of dispersion. */
export const lensFragment = /* glsl */ `precision highp float; float dot2(float v){ return v * v; }  varying vec2 vUv; uniform sampler2D inputBuffer; uniform vec2 uCentre; uniform float uPull, uWave, uRipple, uAspect;
void main(){ vec2 d = (vUv - uCentre) * vec2(uAspect, 1.); float r = length(d) + 1e-4; vec2 dir = d / r / vec2(uAspect, 1.); float ring = exp(-dot2((r - uWave) * 7.)) * uRipple; vec3 c = vec3(0.); float w = 0.;
  for(int i = 0; i < 7; i++){ float k = float(i) / 6., s = uPull * r * (.045 + k * .11) + ring * .045; float shift = (uPull * .006 + ring * .008) * r; vec2 at = vUv - dir * s; float e = 1. - k * .75; c += vec3(texture2D(inputBuffer, at - dir * shift).r, texture2D(inputBuffer, at).g, texture2D(inputBuffer, at + dir * shift).b) * e; w += e; } gl_FragColor = vec4(c / w * (1. + ring * .25), 1.); }`;

// ---- Drive ----------------------------------------------------------------------------------------------------------
export const exhaustVertex = /* glsl */ `varying vec2 vUv; varying float vFacing; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); vFacing = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }`;
/** The wake of the drive: curtains of light, like an aurora, folding slowly around the axis and dissolving as they go. */
export const veilFragment = /* glsl */ `precision highp float; uniform vec3 uColor, uEdge; uniform float uPower, uTime, uJump, uPhase; varying vec2 vUv; varying float vFacing;
float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
void main(){ float a = vUv.x * 6.2831 + uPhase, y = vUv.y, t = uTime; vec2 ring = vec2(cos(a), sin(a)); float fold = n2(ring * 2.2 + vec2(y * 1.6 - t * .5, uPhase)), thread = n2(ring * 9. + vec2(fold * 3.4 - t * .22, y * .9 - t * .7)); float curtain = .16 + 1.25 * pow(thread, 2.6) * (.5 + fold); float fade = pow(max(0., 1. - y), mix(2.3, 1.15, uJump)) * smoothstep(0., .03, y), soft = pow(clamp(vFacing, 0., 1.), 1.25); vec3 c = mix(vec3(.90, .97, 1.), uColor, smoothstep(0., .16, y)); c = mix(c, uEdge, smoothstep(.2, .85, y + (fold - .5) * .5) * .75); gl_FragColor = vec4(c * curtain * fade * soft * uPower, 1.); ${output} }`;
/** One plume of plasma: a tube that swells out of the bell, narrows, and is drawn out by the thrust. */
export const plumeVertex = /* glsl */ `uniform float uReach, uJump; varying vec2 vUv; varying float vFacing; void main(){ float y = position.z; vUv = vec2(uv.x, y); float w = (1. + .22 * smoothstep(0., .10, y)) * mix(1., mix(.30, .16, uJump), smoothstep(.06, 1., y)); vec4 mv = modelViewMatrix * instanceMatrix * vec4(position.xy * w, y * uReach, 1.); vec3 n = normalize(mat3(modelViewMatrix) * vec3(position.xy, 0.)); vFacing = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }`;
export const plumeFragment = /* glsl */ `precision highp float; uniform float uPower, uTime, uJump, uGain, uPhase; varying vec2 vUv; varying float vFacing;
float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
void main(){ float y = vUv.y, a = vUv.x * 6.2831; vec2 ring = vec2(cos(a), sin(a)); float grain = n2(ring * 2.6 + vec2(uPhase, y * 9. - uTime * 5.)), thread = n2(vec2(ring.x * 7. + ring.y * 5., y * 3. - uTime * 3.4 + uPhase)); float body = pow(clamp(vFacing, 0., 1.), 2.6) * (.62 + .38 * grain) * (.75 + .5 * thread * smoothstep(.05, .5, y)); float shock = 1. + .20 * sin(y * 46.) * exp(-y * 7.) * uPower; float fade = exp(-y * mix(4.2, 2.1, uJump)) * smoothstep(1., .55, y); vec3 c = mix(vec3(.72, .90, 1.), vec3(.17, .52, 1.), smoothstep(0., .13, y)); c = mix(c, vec3(.06, .24, .95), smoothstep(.12, .7, y)); gl_FragColor = vec4(c * body * shock * fade * uPower * uGain, 1.); ${output} }`;
/** The plasma inside the ship: white filaments in a blue sheath, drawn aft in waves that quicken with the thrust. */
export const plasmaFragment = /* glsl */ `precision highp float; uniform float uPower, uTime; varying vec2 vUv; varying float vFacing;
float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
void main(){ float y = vUv.y, a = vUv.x * .7854 + y * 1.3, t = uTime; vec2 ring = vec2(cos(a), sin(a)); float slow = n2(ring * 1.7 + vec2(y * 1.4 - t * .5, 3.)), thread = n2(ring * 5. + vec2(slow * 3., y * 2.2 - t * (.7 + uPower * 2.4))); float wave = pow(.5 + .5 * sin(y * 5. - t * (1.1 + uPower * 5.)), 5.), core = pow(vFacing, 1.6); float heat = (.30 + .9 * pow(thread, 2.2)) * (.35 + .65 * core) + wave * core * (.15 + uPower * .7); vec3 c = mix(vec3(.05, .24, .85), vec3(.62, .87, 1.), smoothstep(.15, 1.05, heat)); gl_FragColor = vec4(c * heat * (.42 + uPower * 1.7), 1.); ${output} }`;
/** The exhaust as a real volume: seven jets followed step by step along each line of sight, drawing together and stretching out as the ship gathers speed. */
export const jetsVertex = /* glsl */ `varying vec3 vAt; varying vec3 vEye; void main(){ vAt = position; vEye = (inverse(modelViewMatrix) * vec4(0., 0., 0., 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
export const jetsFragment = /* glsl */ `precision highp float; uniform float uPower, uTime, uJump, uWide; varying vec3 vAt; varying vec3 vEye;
float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
void main(){ vec3 d = vAt - vEye; float A = dot(d.xy, d.xy) + 1e-7, B = dot(vEye.xy, d.xy), C = dot(vEye.xy, vEye.xy) - 1., near = (-B - sqrt(max(0., B * B - A * C))) / A, z0 = (0. - vEye.z) / d.z, z1 = (1. - vEye.z) / d.z; near = clamp(max(near, min(z0, z1)), 0., 1.); float span = (1. - near) / float(STEPS), s = near + span * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))); float thick = length(vec3(d.xy * uWide, d.z * 2.4)) * span; vec3 sum = vec3(0.);
  for (int i = 0; i < STEPS; i++) { vec3 p = vEye + d * s; s += span; float y = clamp(p.z, 0., 1.), along = y * mix(1., 2.2, uJump); vec2 q = p.xy * uWide; float a = atan(q.y, q.x), k = floor(a / 1.0472 + .5) * 1.0472, gather = mix(1.02, mix(.42, .20, uJump), smoothstep(0., .62, y)), w0 = .27 * mix(1., .55, y), w1 = .185 * mix(1., 1.5, smoothstep(0., .5, y));
    float grain = n2(vec2(q.x * 5. + q.y * 4., y * 13. - uTime * 6.)), one = dot(q, q) / (w0 * w0), six = dot(q - vec2(cos(k), sin(k)) * gather, q - vec2(cos(k), sin(k)) * gather) / (w1 * w1), glow = exp(-one) * 1.15 + exp(-six), haze = exp(-dot(q, q) * 1.5) * .10; float shock = 1. + .35 * sin(along * 60.) * exp(-along * 9.) * uPower, fade = exp(-y * mix(4.6, 2.3, uJump)) * smoothstep(1., .6, y) * smoothstep(0., .015, y); float m = (glow * (.55 + .75 * grain) * shock + haze) * fade; vec3 c = mix(vec3(.80, .93, 1.), vec3(.20, .54, 1.), smoothstep(0., .14, y)); c = mix(c, vec3(.08, .26, .95), smoothstep(.12, .75, y)); sum += c * m * thick; }
  gl_FragColor = vec4(sum * uPower * 1.5, 1.); ${output} }`;
/** Energy running along a conduit: dark metal, a faint thread, and pulses that travel aft. */
export const conduitVertex = /* glsl */ `varying vec2 vUv; varying float vFacing; void main(){ vUv = uv / 64.; vec4 mv = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); vFacing = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }`;
/** On the blades, which are drawn three times. */
export const conduitVertices = conduitVertex.replace('modelViewMatrix * vec4', 'modelViewMatrix * instanceMatrix * vec4').replace('normalMatrix * normal', 'normalMatrix * mat3(instanceMatrix) * normal');
export const conduitFragment = /* glsl */ `precision highp float; uniform float uPower, uTime; varying vec2 vUv; varying float vFacing; void main(){ float p = fract(vUv.y * .5 - uTime * (.08 + uPower * .35)), pulse = smoothstep(.0, .5, p) * smoothstep(1., .93, p); vec3 c = vec3(.030, .036, .044) * (.4 + vFacing) + vec3(.08, .30, .62) * (.012 + .03 * uPower) * vFacing + vec3(.16, .52, 1.) * pow(pulse, 18.) * (.06 + uPower * .34) * vFacing; gl_FragColor = vec4(c, 1.); ${output} }`;
