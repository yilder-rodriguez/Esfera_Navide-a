/* =====================================================================
   ESFERA NAVIDEÑA — esfera.js
   La bola de cristal: vidrio, pedestal de madera con placa dorada,
   nieve interior que se arremolina al agitarla.
   ===================================================================== */
import * as THREE from "three";
import { gsap } from "gsap";
import { VERT_VIDRIO, FRAG_VIDRIO } from "./shaders.js";

export const RADIO = 6;
export const PISO = -3.6;            // altura del suelo nevado dentro de la esfera

export function crearEsfera(motor, calidad, textoPlaca) {
  const { scene } = motor;
  const grupo = new THREE.Group();           // todo lo que se mueve al agitar
  scene.add(grupo);
  const interior = new THREE.Group();        // aquí va el pueblo
  grupo.add(interior);

  /* ---------- vidrio ---------- */
  const vidrio = new THREE.Mesh(
    new THREE.SphereGeometry(RADIO, 96, 64),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.07,
      clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2, depthWrite: false,
    })
  );
  vidrio.renderOrder = 10;
  grupo.add(vidrio);

  const brillo = new THREE.Mesh(
    new THREE.SphereGeometry(RADIO * 1.003, 96, 64),
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: VERT_VIDRIO,
      fragmentShader: FRAG_VIDRIO,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  brillo.renderOrder = 11;
  grupo.add(brillo);

  /* ---------- pedestal ---------- */
  const madera = new THREE.MeshPhysicalMaterial({ color: 0x4a1d12, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const oro = new THREE.MeshStandardMaterial({ color: 0xd4a64a, metalness: 1, roughness: 0.25 });
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.6, 3.2, 96), madera);
  pedestal.position.y = -5.6;
  grupo.add(pedestal);
  for (const [r, y] of [[4.62, -4.0], [5.62, -7.18], [5.1, -5.6]]) {
    const aro = new THREE.Mesh(new THREE.TorusGeometry(r, 0.09, 12, 128), oro);
    aro.rotation.x = Math.PI / 2;
    aro.position.y = y;
    grupo.add(aro);
  }

  // placa dorada con el texto
  const placa = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.95), new THREE.MeshStandardMaterial({
    map: texturaPlaca(textoPlaca), metalness: 0.9, roughness: 0.3, transparent: true,
  }));
  placa.position.set(0, -5.75, 5.18);
  placa.rotation.x = -0.3;
  grupo.add(placa);

  /* ---------- piso nevado ---------- */
  const geoPiso = new THREE.CircleGeometry(4.78, 96, 0, Math.PI * 2);
  {
    const p = geoPiso.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const r = Math.hypot(x, y) / 4.78;
      const monticulos = 0.12 * Math.sin(x * 1.7) * Math.cos(y * 1.3) + 0.08 * Math.sin(x * 3.1 + y * 2.3);
      p.setZ(i, (1 - r * r) * 0.25 + monticulos * (1 - r));
    }
    geoPiso.computeVertexNormals();
  }
  const piso = new THREE.Mesh(geoPiso, new THREE.MeshStandardMaterial({ color: 0xc9d3e8, roughness: 0.9 }));
  piso.rotation.x = -Math.PI / 2;
  piso.position.y = PISO;
  interior.add(piso);

  /* ---------- nieve interior ---------- */
  const N = calidad.nieveAdentro;
  const pos = new Float32Array(N * 3);
  const vel = new Float32Array(N * 3);
  const r2 = (RADIO - 0.25) ** 2;
  const nuevoCopo = (i, arriba = false) => {
    let x, y, z;
    do {
      x = (Math.random() - 0.5) * 2 * RADIO;
      z = (Math.random() - 0.5) * 2 * RADIO;
      y = arriba ? 2 + Math.random() * 3.5 : PISO + Math.random() * (RADIO - PISO);
    } while (x * x + y * y + z * z > r2);
    pos.set([x, y, z], i * 3);
    vel.set([0, -(0.25 + Math.random() * 0.35), 0], i * 3);
  };
  for (let i = 0; i < N; i++) nuevoCopo(i);
  const geoN = new THREE.BufferGeometry();
  geoN.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  // shader propio: el tamaño del copo se limita para que de cerca no tape la vista
  const nieve = new THREE.Points(geoN, new THREE.ShaderMaterial({
    uniforms: { uPixel: { value: motor.renderer.getPixelRatio() } },
    vertexShader: /* glsl */ `
      uniform float uPixel;
      varying float vAlpha;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float d = -mv.z;
        gl_PointSize = clamp(55.0 * uPixel / d, 1.0, 6.0 * uPixel);
        vAlpha = smoothstep(0.25, 1.4, d);
      }`,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      void main(){
        float a = smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(vec3(1.0), a * vAlpha * 0.9);
      }`,
    transparent: true,
    depthWrite: false,
  }));
  nieve.frustumCulled = false;
  interior.add(nieve);

  const estado = { remolino: 0 };

  motor.alActualizar((dt, t) => {
    brillo.material.uniforms.uTime.value = t;
    const rem = estado.remolino;
    for (let i = 0; i < N; i++) {
      const k = i * 3;
      let x = pos[k], y = pos[k + 1], z = pos[k + 2];
      // remolino al agitar: gira alrededor del eje y sube
      if (rem > 0.01) {
        vel[k] += (-z * 0.9 + (Math.random() - 0.5) * 2) * rem * dt * 3;
        vel[k + 2] += (x * 0.9 + (Math.random() - 0.5) * 2) * rem * dt * 3;
        vel[k + 1] += (1.2 + Math.random()) * rem * dt * 4;
      }
      // caída suave con un poco de vaivén
      vel[k] *= 1 - 1.2 * dt;
      vel[k + 2] *= 1 - 1.2 * dt;
      vel[k + 1] += (-(0.3) - vel[k + 1]) * dt * 0.8;
      x += (vel[k] + Math.sin(t * 0.7 + i) * 0.08) * dt;
      y += vel[k + 1] * dt;
      z += (vel[k + 2] + Math.cos(t * 0.6 + i) * 0.08) * dt;
      if (y < PISO + 0.05 || x * x + y * y + z * z > r2) {
        if (y < PISO + 0.05) { nuevoCopo(i, true); continue; }
        // rebota contra el vidrio
        const l = Math.sqrt(x * x + y * y + z * z);
        const f = (RADIO - 0.3) / l;
        x *= f; y *= f; z *= f;
        vel[k] *= -0.3; vel[k + 1] *= -0.3; vel[k + 2] *= -0.3;
      }
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
    }
    geoN.attributes.position.needsUpdate = true;
  });

  return {
    grupo, interior,
    /** ¡Agitar la esfera! */
    agitar() {
      gsap.killTweensOf(grupo.rotation);
      const tl = gsap.timeline();
      for (let i = 0; i < 6; i++) {
        const f = (1 - i / 6) * 0.09;
        tl.to(grupo.rotation, { z: (i % 2 ? -1 : 1) * f, x: (i % 2 ? 1 : -1) * f * 0.5, duration: 0.09, ease: "sine.inOut" });
      }
      tl.to(grupo.rotation, { z: 0, x: 0, duration: 0.4, ease: "elastic.out(1, 0.4)" });
      estado.remolino = 1;
      gsap.to(estado, { remolino: 0, duration: 2.6, ease: "power2.out" });
    },
  };
}

/* ---------- textura de la placa: letras doradas grabadas ---------- */
function texturaPlaca(texto) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 232;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 232);
  grad.addColorStop(0, "#f6d98a");
  grad.addColorStop(0.5, "#c79a3c");
  grad.addColorStop(1, "#8a6420");
  g.fillStyle = grad;
  g.beginPath();
  g.roundRect(8, 8, 1008, 216, 40);
  g.fill();
  g.strokeStyle = "rgba(90,60,10,.8)";
  g.lineWidth = 6;
  g.beginPath();
  g.roundRect(24, 24, 976, 184, 30);
  g.stroke();
  let tam = 86;
  g.font = `italic 600 ${tam}px "Cormorant Garamond", Georgia, serif`;
  while (g.measureText(texto).width > 900 && tam > 30) {
    tam -= 4;
    g.font = `italic 600 ${tam}px "Cormorant Garamond", Georgia, serif`;
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "rgba(255,240,200,.6)";
  g.fillText(texto, 514, 120);
  g.fillStyle = "#4a2e08";
  g.fillText(texto, 512, 117);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
