/* =====================================================================
   ESFERA NAVIDEÑA — shaders.js
   Todo el GLSL: cielo con aurora, edificios con ventanas, nieve,
   vidrio de la esfera, fuegos artificiales y el "modo código".
   ===================================================================== */

export const RUIDO = /* glsl */ `
vec3 mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x){ return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g  = step(x0.yzx, x0.xyz);
  vec3 l  = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j  = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x  = x_ * ns.x + ns.yyyy;
  vec4 y  = y_ * ns.x + ns.yyyy;
  vec4 h  = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.5 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 105.0 * dot(m * m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
float fbm(vec3 p){
  float f = 0.0; float a = 0.5;
  for (int i = 0; i < 4; i++) { f += a * snoise(p); p *= 2.03; a *= 0.5; }
  return f;
}
float hash13(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
`;

/* ---------- CIELO: noche, resplandor de la ciudad, aurora y estrellas ---------- */
export const VERT_CIELO = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;            // siempre al fondo
}
`;
export const FRAG_CIELO = /* glsl */ `
uniform float uTime;
uniform float uAurora;
varying vec3 vDir;
${RUIDO}
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(vec3(0.012, 0.016, 0.045), vec3(0.03, 0.02, 0.075), smoothstep(-0.05, 0.7, h));
  // la ciudad ilumina el horizonte
  col += vec3(0.32, 0.16, 0.07) * exp(-abs(h) * 10.0) * 0.55;

  // aurora boreal
  if (h > 0.02) {
    float n = fbm(vec3(d.x * 2.5, d.z * 2.5 + uTime * 0.02, uTime * 0.015));
    float cortina = pow(0.5 + 0.5 * sin(d.x * 5.0 + d.z * 3.0 + n * 5.0 + uTime * 0.08), 3.0);
    float altura = smoothstep(0.12, 0.38, h) * (1.0 - smoothstep(0.55, 0.9, h));
    vec3 cA = mix(vec3(0.05, 0.95, 0.55), vec3(0.65, 0.25, 1.0), smoothstep(0.25, 0.65, h + n * 0.2));
    col += cA * cortina * altura * (0.35 + 0.65 * (n * 0.5 + 0.5)) * 0.55 * uAurora;
  }

  // estrellas
  vec3 celda = floor(d * 380.0);
  float s = hash13(celda);
  float brilla = step(0.9982, s) * smoothstep(-0.02, 0.15, h);
  col += vec3(0.9, 0.93, 1.0) * brilla * (0.55 + 0.45 * sin(uTime * (1.5 + s * 3.0) + s * 80.0));
  gl_FragColor = vec4(col, 1.0);
}
`;

/* ---------- EDIFICIOS: ventanas procedurales que se encienden en ondas ---------- */
export const VERT_EDIFICIO = /* glsl */ `
varying vec3 vLocal;
varying vec3 vEscala;
varying vec3 vSemilla;
varying vec3 vNormalW;
varying float vDist;
void main(){
  mat4 m = instanceMatrix;
  vEscala = vec3(length(m[0].xyz), length(m[1].xyz), length(m[2].xyz));
  vSemilla = m[3].xyz;
  vLocal = position;
  vec4 w = modelMatrix * m * vec4(position, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * mat3(m) * normal);
  vec4 mv = viewMatrix * w;
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;
export const FRAG_EDIFICIO = /* glsl */ `
uniform float uTime;
uniform float uEncendido;     // radio (en metros) hasta donde ya llegaron las luces
uniform vec3 uNiebla;
varying vec3 vLocal;
varying vec3 vEscala;
varying vec3 vSemilla;
varying vec3 vNormalW;
varying float vDist;
float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main(){
  vec3 n = normalize(vNormalW);
  vec3 col;
  if (n.y > 0.5) {
    col = vec3(0.55, 0.62, 0.78) * 0.18;                      // techo con nieve
  } else {
    float u = abs(n.x) > 0.5 ? vLocal.z * vEscala.z : vLocal.x * vEscala.x;
    float v = (vLocal.y + 0.5) * vEscala.y;
    vec2 g = vec2(u / 0.95, v / 1.15);
    vec2 cel = floor(g);
    vec2 f = fract(g);
    float ventana = step(0.18, f.x) * step(f.x, 0.82) * step(0.22, f.y) * step(f.y, 0.8);
    float semilla = dot(vSemilla, vec3(1.0, 7.0, 13.0)) + n.x * 3.0 + n.z * 5.0;
    float h = hash(vec3(cel, semilla));
    float onda = step(length(vSemilla.xz), uEncendido);
    float prendida = step(0.5, h) * onda;
    prendida *= step(0.04, fract(h * 37.0 + floor(uTime * 0.15 + h * 20.0) * 0.618));   // algunas se apagan y prenden
    vec3 calida = vec3(1.0, 0.72, 0.38);
    vec3 fria = vec3(0.55, 0.75, 1.0);
    vec3 navidad = mix(vec3(1.0, 0.2, 0.25), vec3(0.2, 1.0, 0.45), step(0.5, fract(h * 13.0)));
    vec3 cV = h > 0.93 ? navidad : mix(calida, fria, step(0.82, h));
    col = vec3(0.022, 0.026, 0.045) + cV * ventana * prendida * (0.9 + 0.8 * hash(vec3(cel, 3.0)));
    // borde de luces navideñas en la azotea
    float borde = step(vEscala.y - 0.18, v) * step(0.5, fract(u * 1.5)) * onda;
    col += mix(vec3(1.0, 0.25, 0.2), vec3(1.0, 0.85, 0.3), step(0.5, fract(u * 0.75 + uTime * 0.5))) * borde * 1.5;
  }
  float niebla = 1.0 - exp(-vDist * 0.0045);
  gl_FragColor = vec4(mix(col, uNiebla, niebla), 1.0);
}
`;

/* ---------- NIEVE (afuera): caja de copos que sigue a la cámara ---------- */
export const VERT_NIEVE = /* glsl */ `
uniform float uTime;
uniform vec3 uCentro;
uniform float uCaja;
uniform float uPixel;
uniform float uViento;
attribute float aTam;
attribute float aVel;
attribute float aFase;
varying float vAlpha;
void main(){
  vec3 p = position;
  p.y -= uTime * aVel;
  p.x += sin(uTime * 0.6 + aFase) * 0.9 + uTime * uViento;
  p.z += cos(uTime * 0.45 + aFase * 1.7) * 0.9;
  p = mod(p - uCentro + uCaja * 0.5, uCaja) - uCaja * 0.5 + uCentro;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aTam * uPixel * (55.0 / -mv.z);
  vec3 r = abs(p - uCentro) / (uCaja * 0.5);
  vAlpha = (1.0 - smoothstep(0.75, 1.0, max(r.x, max(r.y, r.z))));
}
`;
export const FRAG_COPO = /* glsl */ `
uniform float uOpacidad;
varying float vAlpha;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.1, d);
  gl_FragColor = vec4(vec3(0.95, 0.97, 1.0), a * vAlpha * uOpacidad);
}
`;

/* ---------- VIDRIO de la esfera: brillo en el borde (fresnel) ---------- */
export const VERT_VIDRIO = /* glsl */ `
varying vec3 vNormalW;
varying vec3 vPosW;
void main(){
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPosW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
export const FRAG_VIDRIO = /* glsl */ `
uniform float uTime;
varying vec3 vNormalW;
varying vec3 vPosW;
void main(){
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vPosW);
  float f = pow(1.0 - abs(dot(N, V)), 3.0);
  // reflejo de una "ventana" de luz que da la sensación de vidrio
  vec3 L = normalize(vec3(-0.6, 0.8, 0.5));
  float brillo = pow(max(dot(reflect(-V, N), L), 0.0), 60.0);
  vec3 col = vec3(0.55, 0.75, 1.0) * f * 0.9 + vec3(1.0) * brillo * 1.4;
  gl_FragColor = vec4(col, f * 0.7 + brillo);
}
`;

/* ---------- FUEGOS ARTIFICIALES ---------- */
export const VERT_FUEGO = /* glsl */ `
uniform float uPixel;
attribute float aVida;
attribute vec3 aColor;
varying vec3 vColor;
varying float vVida;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (2.0 + 4.0 * aVida) * uPixel * (60.0 / -mv.z);
  vColor = aColor;
  vVida = aVida;
}
`;
export const FRAG_FUEGO = /* glsl */ `
varying vec3 vColor;
varying float vVida;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d) * vVida;
  gl_FragColor = vec4(vColor * (1.0 + vVida * 2.0), a);
}
`;

/* ---------- POST: MODO CÓDIGO ----------
   Divide la pantalla en celdas; cada celda toma el color de la escena
   y dibuja un caracter de código. Además cae "lluvia" por columnas. */
export const POST_CODIGO = {
  uniforms: {
    tDiffuse: { value: null },
    tGlifos: { value: null },
    uRes: { value: null },
    uCodigo: { value: 0 },
    uTime: { value: 0 },
    uCelda: { value: 10 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform sampler2D tGlifos;
    uniform vec2 uRes;
    uniform float uCodigo;
    uniform float uTime;
    uniform float uCelda;
    varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){
      vec4 escena = texture2D(tDiffuse, vUv);
      if (uCodigo < 0.001) { gl_FragColor = escena; return; }

      vec2 px = vUv * uRes;
      vec2 celda = floor(px / uCelda);
      vec2 dentro = fract(px / uCelda);
      vec3 c = texture2D(tDiffuse, (celda + 0.5) * uCelda / uRes).rgb;
      float lum = dot(c, vec3(0.299, 0.587, 0.114));

      // lluvia de código que cae por columnas
      float filas = uRes.y / uCelda;
      float vel = 6.0 + hash(vec2(celda.x, 1.0)) * 14.0;
      float cabeza = fract(uTime * vel / filas + hash(vec2(celda.x, 7.0)));
      float y = celda.y / filas;
      float dist = fract(y - (1.0 - cabeza));
      float estela = exp(-dist * 9.0);

      // el caracter cambia con el tiempo
      float cambio = floor(uTime * (1.5 + hash(celda) * 6.0));
      float idx = floor(hash(celda + cambio * 0.17) * 64.0);
      vec2 g = vec2(mod(idx, 8.0), floor(idx / 8.0));
      vec2 uvG = vec2((g.x + dentro.x) / 8.0, 1.0 - (g.y + 1.0 - dentro.y) / 8.0);
      float glifo = texture2D(tGlifos, uvG).r;

      // las zonas oscuras casi no tienen letras: así se ve la forma de la escena
      float forma = smoothstep(0.1, 0.62, sqrt(lum));
      float brillo = forma * 2.2 + estela * 0.22 * (0.25 + forma);
      vec3 tinte = mix(vec3(0.15, 1.0, 0.45), c / max(lum, 0.05) * 0.9 + vec3(0.02, 0.12, 0.05), 0.72);
      vec3 cod = tinte * glifo * brillo + vec3(0.75, 1.0, 0.85) * glifo * pow(estela, 8.0);

      // transición: el código "barre" la pantalla de abajo hacia arriba con glitch
      float glitch = hash(vec2(celda.y, floor(uTime * 18.0))) * 0.06;
      float k = smoothstep(vUv.y * 0.5, vUv.y * 0.5 + 0.08, uCodigo * 1.6 - glitch);
      gl_FragColor = vec4(mix(escena.rgb, cod, k), 1.0);
    }
  `,
};

/* ---------- POST: color final (viñeta y fundidos) ---------- */
export const POST_COLOR = {
  uniforms: { tDiffuse: { value: null }, uNegro: { value: 0 }, uVineta: { value: 1 } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uNegro;
    uniform float uVineta;
    varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float d = distance(vUv, vec2(0.5));
      c.rgb *= mix(1.0, smoothstep(0.95, 0.35, d), uVineta * 0.6);
      c.rgb *= 1.0 - uNegro;
      gl_FragColor = c;
    }
  `,
};
