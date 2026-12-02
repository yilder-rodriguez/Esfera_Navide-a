/* =====================================================================
   ESFERA NAVIDEÑA — ciudad.js
   La ciudad nocturna alrededor de la esfera: cielo con aurora,
   suelo nevado, avenidas, edificios con ventanas, carros y nieve.
   ===================================================================== */
import * as THREE from "three";
import { gsap } from "gsap";
import { VERT_CIELO, FRAG_CIELO, VERT_EDIFICIO, FRAG_EDIFICIO, VERT_NIEVE, FRAG_COPO } from "./shaders.js";

const AVENIDAS = [42, 85, 135, 190];      // radios de las avenidas circulares

export function crearCiudad(motor, calidad) {
  const { scene, camera } = motor;
  const grupo = new THREE.Group();
  scene.add(grupo);
  const estado = { encendido: 0 };

  /* ---------- cielo ---------- */
  const matCielo = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAurora: { value: 1 } },
    vertexShader: VERT_CIELO,
    fragmentShader: FRAG_CIELO,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), matCielo);
  cielo.frustumCulled = false;
  cielo.renderOrder = -10;
  scene.add(cielo);

  /* ---------- suelo nevado ---------- */
  const suelo = new THREE.Mesh(
    new THREE.CircleGeometry(900, 96),
    new THREE.MeshStandardMaterial({ color: 0x2a3348, roughness: 0.85, metalness: 0 })
  );
  suelo.rotation.x = -Math.PI / 2;
  suelo.position.y = -7.2;
  grupo.add(suelo);

  // plaza alrededor de la esfera
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(30, 64),
    new THREE.MeshStandardMaterial({ color: 0x3a4560, roughness: 0.6, metalness: 0.1 })
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = -7.15;
  grupo.add(plaza);

  // avenidas
  const matAv = new THREE.MeshStandardMaterial({ color: 0x0b0e16, roughness: 0.4, metalness: 0.2 });
  for (const r of AVENIDAS) {
    const av = new THREE.Mesh(new THREE.RingGeometry(r - 4, r + 4, 160), matAv);
    av.rotation.x = -Math.PI / 2;
    av.position.y = -7.1;
    grupo.add(av);
  }
  for (let i = 0; i < 8; i++) {
    const av = new THREE.Mesh(new THREE.PlaneGeometry(7, 200), matAv);
    av.rotation.x = -Math.PI / 2;
    av.rotation.z = (i / 8) * Math.PI;
    av.position.y = -7.09;
    grupo.add(av);
  }

  /* ---------- edificios ---------- */
  const matEd = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uEncendido: { value: 0 }, uNiebla: { value: new THREE.Color(0x0a0c18) } },
    vertexShader: VERT_EDIFICIO,
    fragmentShader: FRAG_EDIFICIO,
  });
  const geoEd = new THREE.BoxGeometry(1, 1, 1);
  const edificios = new THREE.InstancedMesh(geoEd, matEd, calidad.edificios);
  edificios.frustumCulled = false;
  {
    const m = new THREE.Object3D();
    let i = 0;
    let intentos = 0;
    while (i < calidad.edificios && intentos < calidad.edificios * 20) {
      intentos++;
      const r = 50 + Math.pow(Math.random(), 0.8) * 260;
      const a = Math.random() * Math.PI * 2;
      // no construir encima de las avenidas
      if (AVENIDAS.some((av) => Math.abs(r - av) < 9)) continue;
      const ancho = 5 + Math.random() * 9;
      const fondo = 5 + Math.random() * 9;
      // ni encima de las avenidas rectas (salen cada 22.5° hasta 100 m)
      const paso = Math.PI / 8;
      let d = ((a % paso) + paso) % paso;
      d = Math.min(d, paso - d);
      if (r < 108 && d * r < 4 + Math.max(ancho, fondo) * 0.75) continue;
      const centro = 1 - Math.min(1, (r - 50) / 260);
      const alto = 6 + Math.pow(Math.random(), 2.2) * (25 + 85 * centro);
      m.position.set(Math.cos(a) * r, -7.2 + alto / 2, Math.sin(a) * r);
      m.rotation.set(0, -a + (Math.random() < 0.5 ? 0 : Math.PI / 2), 0);
      m.scale.set(ancho, alto, fondo);
      m.updateMatrix();
      edificios.setMatrixAt(i++, m.matrix);
    }
    edificios.count = i;
  }
  grupo.add(edificios);

  /* ---------- carros (luces que se mueven por las avenidas) ---------- */
  const NA = calidad.autos;
  const autos = [];
  const posA = new Float32Array(NA * 3);
  const colA = new Float32Array(NA * 3);
  for (let i = 0; i < NA; i++) {
    const r = AVENIDAS[i % AVENIDAS.length] + (i % 2 ? 2 : -2);
    const sentido = i % 2 ? 1 : -1;
    autos.push({ r, a: Math.random() * Math.PI * 2, v: sentido * (0.04 + Math.random() * 0.05) * (60 / r) });
    const c = sentido > 0 ? [1.6, 0.18, 0.12] : [1.6, 1.45, 1.2];      // rojas atrás, blancas adelante
    colA.set(c, i * 3);
  }
  const geoA = new THREE.BufferGeometry();
  geoA.setAttribute("position", new THREE.BufferAttribute(posA, 3));
  geoA.setAttribute("color", new THREE.BufferAttribute(colA, 3));
  const puntosAutos = new THREE.Points(geoA, new THREE.PointsMaterial({
    size: 1.1, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0,
  }));
  puntosAutos.frustumCulled = false;
  grupo.add(puntosAutos);

  /* ---------- faroles de la plaza ---------- */
  const matPoste = new THREE.MeshStandardMaterial({ color: 0x1a1d26, metalness: 0.6, roughness: 0.4 });
  const matBombillo = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1.2) });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 6, 8), matPoste);
    poste.position.set(Math.cos(a) * 24, -4.2, Math.sin(a) * 24);
    const bombillo = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), matBombillo);
    bombillo.position.set(0, 3.2, 0);
    poste.add(bombillo);
    grupo.add(poste);
  }

  /* ---------- nieve afuera ---------- */
  const NN = calidad.nieveAfuera;
  const CAJA = 90;
  const pos = new Float32Array(NN * 3);
  const tam = new Float32Array(NN);
  const vel = new Float32Array(NN);
  const fase = new Float32Array(NN);
  for (let i = 0; i < NN; i++) {
    pos.set([(Math.random() - 0.5) * CAJA, (Math.random() - 0.5) * CAJA, (Math.random() - 0.5) * CAJA], i * 3);
    tam[i] = 0.6 + Math.random() * 1.6;
    vel[i] = 1.2 + Math.random() * 2.2;
    fase[i] = Math.random() * 6.28;
  }
  const geoN = new THREE.BufferGeometry();
  geoN.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geoN.setAttribute("aTam", new THREE.BufferAttribute(tam, 1));
  geoN.setAttribute("aVel", new THREE.BufferAttribute(vel, 1));
  geoN.setAttribute("aFase", new THREE.BufferAttribute(fase, 1));
  const matN = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uCentro: { value: new THREE.Vector3() }, uCaja: { value: CAJA },
      uPixel: { value: motor.renderer.getPixelRatio() }, uViento: { value: 0.4 }, uOpacidad: { value: 0.85 },
    },
    vertexShader: VERT_NIEVE,
    fragmentShader: FRAG_COPO,
    transparent: true,
    depthWrite: false,
  });
  const nieve = new THREE.Points(geoN, matN);
  nieve.frustumCulled = false;
  scene.add(nieve);

  /* ---------- luz de luna ---------- */
  const luna = new THREE.DirectionalLight(0x9fb4ff, 0.55);
  luna.position.set(-40, 60, -30);
  scene.add(luna);
  scene.add(new THREE.HemisphereLight(0x3b4a7a, 0x0a0a12, 0.45));

  /* ---------- actualizar ---------- */
  motor.alActualizar((dt, t) => {
    matCielo.uniforms.uTime.value = t;
    matEd.uniforms.uTime.value = t;
    matEd.uniforms.uEncendido.value = estado.encendido;
    matN.uniforms.uTime.value = t;
    matN.uniforms.uCentro.value.copy(camera.position);
    for (let i = 0; i < NA; i++) {
      const au = autos[i];
      au.a += au.v * dt;
      posA[i * 3] = Math.cos(au.a) * au.r;
      posA[i * 3 + 1] = -6.6;
      posA[i * 3 + 2] = Math.sin(au.a) * au.r;
    }
    geoA.attributes.position.needsUpdate = true;
  });

  return {
    cielo: matCielo,
    /** las luces de la ciudad se encienden en ondas desde la esfera hacia afuera */
    encender(dur = 7) {
      gsap.to(estado, { encendido: 330, duration: dur, ease: "power1.in" });
      gsap.to(puntosAutos.material, { opacity: 1, duration: dur * 0.6, delay: dur * 0.3 });
    },
    viento(v) { matN.uniforms.uViento.value = v; },
  };
}
