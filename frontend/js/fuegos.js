/* =====================================================================
   ESFERA NAVIDEÑA — fuegos.js
   Fuegos artificiales sobre la ciudad: cohete que sube, explota en
   cientos de chispas con gravedad y se apaga.
   ===================================================================== */
import * as THREE from "three";
import { VERT_FUEGO, FRAG_FUEGO } from "./shaders.js";

const PALETAS = [
  ["#ff3b5c", "#ffd23f"], ["#3bd16f", "#ffffff"], ["#4aa8ff", "#c9a7ff"],
  ["#ffd23f", "#ff8a3d"], ["#ff7ad9", "#ffffff"], ["#ffffff", "#9fe8ff"],
];

export function crearFuegos(motor, alExplotar = () => {}) {
  const MAX = 9000;
  const pos = new Float32Array(MAX * 3);
  const col = new Float32Array(MAX * 3);
  const vida = new Float32Array(MAX);
  const vel = new Float32Array(MAX * 3);
  const dura = new Float32Array(MAX);
  let libre = 0;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aVida", new THREE.BufferAttribute(vida, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uPixel: { value: motor.renderer.getPixelRatio() } },
    vertexShader: VERT_FUEGO,
    fragmentShader: FRAG_FUEGO,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const puntos = new THREE.Points(geo, mat);
  puntos.frustumCulled = false;
  motor.scene.add(puntos);

  const cohetes = [];
  const c = new THREE.Color();

  function particula(p, v, color, d) {
    const i = libre;
    libre = (libre + 1) % MAX;
    pos.set([p.x, p.y, p.z], i * 3);
    vel.set([v.x, v.y, v.z], i * 3);
    col.set([color.r, color.g, color.b], i * 3);
    vida[i] = 1;
    dura[i] = d;
  }

  function lanzar(x, z, retraso = 0) {
    setTimeout(() => {
      cohetes.push({
        p: new THREE.Vector3(x, -7, z),
        v: new THREE.Vector3((Math.random() - 0.5) * 3, 34 + Math.random() * 14, (Math.random() - 0.5) * 3),
        t: 1.4 + Math.random() * 0.6,
        paleta: PALETAS[(Math.random() * PALETAS.length) | 0],
      });
    }, retraso);
  }

  function explotar(cohete) {
    const n = 260 + ((Math.random() * 160) | 0);
    const tipo = Math.random();
    for (let i = 0; i < n; i++) {
      const dir = new THREE.Vector3().randomDirection();
      let rapidez = 14 + Math.random() * 6;
      if (tipo < 0.3) rapidez = 18;                       // esfera perfecta
      if (tipo > 0.8) dir.y *= 0.25;                      // anillo
      c.set(cohete.paleta[i % 2]);
      particula(cohete.p, dir.multiplyScalar(rapidez), c, 1.6 + Math.random() * 1.2);
    }
    alExplotar(cohete.p);
  }

  motor.alActualizar((dt) => {
    for (let k = cohetes.length - 1; k >= 0; k--) {
      const r = cohetes[k];
      r.t -= dt;
      r.v.y -= 9 * dt;
      r.p.addScaledVector(r.v, dt);
      c.setRGB(1.5, 1.1, 0.6);
      particula(r.p, new THREE.Vector3((Math.random() - 0.5) * 2, -3, (Math.random() - 0.5) * 2), c, 0.5);   // estela
      if (r.t <= 0) {
        explotar(r);
        cohetes.splice(k, 1);
      }
    }
    const freno = Math.exp(-1.6 * dt);
    for (let i = 0; i < MAX; i++) {
      if (vida[i] <= 0) continue;
      const k = i * 3;
      vel[k] *= freno; vel[k + 1] = vel[k + 1] * freno - 6 * dt; vel[k + 2] *= freno;
      pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
      vida[i] = Math.max(0, vida[i] - dt / dura[i]);
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.aColor.needsUpdate = true;
    geo.attributes.aVida.needsUpdate = true;
  });

  return {
    /** un show de varios cohetes alrededor de la esfera */
    show(cantidad = 8) {
      for (let i = 0; i < cantidad; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 35 + Math.random() * 60;
        lanzar(Math.cos(a) * r, Math.sin(a) * r, i * 380 + Math.random() * 300);
      }
    },
  };
}
