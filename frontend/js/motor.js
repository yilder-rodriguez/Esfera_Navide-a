/* =====================================================================
   ESFERA NAVIDEÑA — motor.js
   Renderer, cámara, controles, post-proceso (bloom + modo código),
   vuelos de cámara, temblor y calidad automática.
   ===================================================================== */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { gsap } from "gsap";
import { POST_CODIGO, POST_COLOR } from "./shaders.js";

export function detectarCalidad() {
  const movil = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth < 768;
  const baja = movil || (navigator.hardwareConcurrency || 4) <= 4;
  return {
    movil,
    baja,
    pixelRatio: Math.min(window.devicePixelRatio, baja ? 1.25 : 1.75),
    edificios: baja ? 700 : 1600,
    nieveAfuera: baja ? 3000 : 7000,
    nieveAdentro: baja ? 1200 : 2500,
    autos: baja ? 300 : 700,
  };
}

export function crearMotor(canvas, calidad) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !calidad.movil, powerPreference: "high-performance" });
  renderer.setPixelRatio(calidad.pixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02030a);
  scene.fog = new THREE.FogExp2(0x0a0c18, 0.0045);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;

  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 2500);
  camera.position.set(0, 60, 140);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 9;
  controls.maxDistance = 160;
  controls.maxPolarAngle = Math.PI * 0.52;
  controls.target.set(0, -0.5, 0);
  controls.enabled = false;

  /* ---------- post-proceso ---------- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.85, 0.55, 0.7);
  composer.addPass(bloom);
  const codigo = new ShaderPass(POST_CODIGO);
  codigo.uniforms.tGlifos.value = crearAtlasGlifos();
  codigo.uniforms.uRes.value = new THREE.Vector2(1, 1);
  composer.addPass(codigo);
  const color = new ShaderPass(POST_COLOR);
  composer.addPass(color);
  composer.addPass(new OutputPass());

  function ajustar() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    composer.setPixelRatio(calidad.pixelRatio);
    bloom.resolution.set(w * 0.5, h * 0.5);
    codigo.uniforms.uRes.value.set(w * calidad.pixelRatio, h * calidad.pixelRatio);
    codigo.uniforms.uCelda.value = Math.round((calidad.movil ? 9 : 11) * calidad.pixelRatio);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", ajustar);
  ajustar();

  /* ---------- bucle ---------- */
  const tareas = [];
  const reloj = new THREE.Clock();
  let temblor = 0;
  const off = new THREE.Vector3();

  renderer.setAnimationLoop(() => {
    const dt = Math.min(reloj.getDelta(), 0.05);
    const t = reloj.elapsedTime;
    codigo.uniforms.uTime.value = t;
    for (const f of tareas) f(dt, t);
    controls.update();
    temblor *= Math.pow(0.05, dt);
    off.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(temblor);
    camera.position.add(off);
    composer.render();
    camera.position.sub(off);
  });

  return {
    scene, camera, controls, renderer, bloom,
    post: { codigo: codigo.uniforms, color: color.uniforms },
    alActualizar: (f) => tareas.push(f),
    temblar: (f) => (temblor = Math.max(temblor, f)),

    /** vuela la cámara a una posición mirando a un objetivo */
    volar(pos, objetivo, { duracion = 3, ease = "power3.inOut", min = 9, max = 160 } = {}) {
      controls.enabled = false;
      return new Promise((ok) => {
        gsap.to(controls.target, { x: objetivo.x, y: objetivo.y, z: objetivo.z, duration: duracion, ease });
        gsap.to(camera.position, {
          x: pos.x, y: pos.y, z: pos.z, duration: duracion, ease,
          onComplete() {
            controls.minDistance = min;
            controls.maxDistance = max;
            controls.enabled = true;
            ok();
          },
        });
        // durante el vuelo se permite cualquier distancia
        controls.minDistance = 0.1;
        controls.maxDistance = 1000;
      });
    },
  };
}

/* ---------- atlas de 64 caracteres de código (8×8) para el modo código ---------- */
function crearAtlasGlifos() {
  const chars = "{}[]()<>;=+-*/&|!?:.01λΣπ∞#$%@abcdefxyzconstletifforwhile=>*++--&&||!=" ;
  const lista = [...new Set([...chars])].slice(0, 64);
  while (lista.length < 64) lista.push("0");
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#fff";
  g.font = '600 46px "JetBrains Mono", "DejaVu Sans Mono", monospace';
  g.textAlign = "center";
  g.textBaseline = "middle";
  lista.forEach((ch, i) => g.fillText(ch, (i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 34));
  const t = new THREE.CanvasTexture(c);
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  return t;
}

/* ---------- textura de brillo redondo ---------- */
export function texturaBrillo(centro = "rgba(255,255,255,1)", medio = "rgba(255,210,140,.35)") {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, centro);
  grad.addColorStop(0.25, medio);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
