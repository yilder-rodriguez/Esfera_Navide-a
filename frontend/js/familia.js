/* =====================================================================
   ESFERA NAVIDEÑA — familia.js
   La familia frente al árbol (papá, mamá, dos niños) y su perrito.
   Figuras hechas con formas simples y animadas con código.
   ===================================================================== */
import * as THREE from "three";
import { PISO } from "./esfera.js";

const PIEL = [0xe8b48f, 0xc98e67, 0xf1c6a4, 0xa86f4c];

const MIEMBROS = [
  // altura, abrigo, gorro, bufanda, piel
  { nombre: "papá", alto: 0.66, abrigo: 0x23345e, gorro: 0x8a1c1c, bufanda: 0xd9b24c, piel: 1 },
  { nombre: "mamá", alto: 0.6, abrigo: 0x9e1b32, gorro: 0xf2f2f2, bufanda: 0x2f6e3e, piel: 0 },
  { nombre: "niña", alto: 0.44, abrigo: 0x2f8a57, gorro: 0xff6fa8, bufanda: 0xffffff, piel: 2 },
  { nombre: "niño", alto: 0.38, abrigo: 0xe0a419, gorro: 0x1e5bc6, bufanda: 0xc8102e, piel: 3 },
];

export function crearFamilia(motor, interior) {
  const familia = new THREE.Group();
  familia.position.set(0.35, PISO + 0.2, 1.55);
  familia.rotation.y = -0.35;            // mirando un poco hacia el árbol
  interior.add(familia);

  const personas = MIEMBROS.map((d, i) => {
    const p = crearPersona(d);
    p.position.x = -0.55 + i * 0.36;
    familia.add(p);
    return p;
  });

  const perro = crearPerro();
  perro.position.set(1.0, 0, 0.12);
  perro.rotation.y = -0.6;
  familia.add(perro);

  motor.alActualizar((dt, t) => {
    personas.forEach((p, i) => {
      const { cuerpo, cabeza, brazos } = p.userData;
      // respiran y se mecen un poquito
      cuerpo.position.y = p.userData.yCuerpo + Math.sin(t * 2 + i) * 0.006;
      cabeza.rotation.y = Math.sin(t * 0.5 + i * 1.7) * 0.35;
      cabeza.rotation.z = Math.sin(t * 0.8 + i) * 0.05;
      // tomados de las manos: los brazos se balancean juntos
      brazos[0].rotation.z = 0.5 + Math.sin(t * 1.5) * 0.08;
      brazos[1].rotation.z = -0.5 + Math.sin(t * 1.5) * 0.08;
    });
    // el niño salta de emoción cada tanto
    const salto = Math.max(0, Math.sin(t * 3.2)) * (Math.sin(t * 0.4) > 0.3 ? 1 : 0);
    personas[3].position.y = salto * 0.12;
    personas[2].position.y = Math.max(0, Math.sin(t * 3.2 + 1.5)) * (Math.sin(t * 0.4 + 2) > 0.5 ? 0.08 : 0);
    // el perro mueve la cola
    perro.userData.cola.rotation.y = Math.sin(t * 14) * 0.6;
    perro.userData.cabeza.rotation.x = Math.sin(t * 2) * 0.08;
  });

  return { familia };
}

function crearPersona({ alto, abrigo, gorro, bufanda, piel }) {
  const g = new THREE.Group();
  const s = alto / 0.6;
  const matAbrigo = new THREE.MeshStandardMaterial({ color: abrigo, roughness: 0.75 });
  const matPiel = new THREE.MeshStandardMaterial({ color: PIEL[piel], roughness: 0.6 });
  const matPantalon = new THREE.MeshStandardMaterial({ color: 0x1b1b22, roughness: 0.8 });

  // piernas
  for (const x of [-0.045, 0.045]) {
    const pierna = new THREE.Mesh(new THREE.CapsuleGeometry(0.035 * s, 0.14 * s, 4, 8), matPantalon);
    pierna.position.set(x * s, 0.1 * s, 0);
    g.add(pierna);
  }
  // cuerpo (abrigo)
  const cuerpo = new THREE.Mesh(new THREE.CapsuleGeometry(0.1 * s, 0.17 * s, 6, 14), matAbrigo);
  cuerpo.scale.z = 0.8;
  const yCuerpo = 0.33 * s;
  cuerpo.position.y = yCuerpo;
  g.add(cuerpo);
  // botones
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.012 * s, 6, 4), new THREE.MeshStandardMaterial({ color: 0xf2e6c8 }));
    b.position.set(0, (0.4 - i * 0.07) * s, 0.083 * s);
    g.add(b);
  }
  // bufanda
  const buf = new THREE.Mesh(new THREE.TorusGeometry(0.07 * s, 0.025 * s, 8, 16), new THREE.MeshStandardMaterial({ color: bufanda, roughness: 0.8 }));
  buf.rotation.x = Math.PI / 2;
  buf.position.y = 0.5 * s;
  g.add(buf);
  const punta = new THREE.Mesh(new THREE.BoxGeometry(0.04 * s, 0.12 * s, 0.02 * s), buf.material);
  punta.position.set(0.04 * s, 0.44 * s, 0.07 * s);
  punta.rotation.z = 0.2;
  g.add(punta);
  // cabeza
  const cabeza = new THREE.Group();
  cabeza.position.y = 0.6 * s;
  const cara = new THREE.Mesh(new THREE.SphereGeometry(0.085 * s, 18, 14), matPiel);
  cabeza.add(cara);
  for (const x of [-0.03, 0.03]) {
    const ojo = new THREE.Mesh(new THREE.SphereGeometry(0.011 * s, 6, 4), new THREE.MeshBasicMaterial({ color: 0x1a1010 }));
    ojo.position.set(x * s, 0.01 * s, 0.078 * s);
    cabeza.add(ojo);
  }
  const mejillas = new THREE.MeshBasicMaterial({ color: 0xff8f8f, transparent: true, opacity: 0.55 });
  for (const x of [-0.05, 0.05]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.014 * s, 6, 4), mejillas);
    m.position.set(x * s, -0.02 * s, 0.07 * s);
    cabeza.add(m);
  }
  // gorro de lana con pompón
  const matGorro = new THREE.MeshStandardMaterial({ color: gorro, roughness: 0.9 });
  const gorroM = new THREE.Mesh(new THREE.SphereGeometry(0.09 * s, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), matGorro);
  gorroM.position.y = 0.012 * s;
  cabeza.add(gorroM);
  const borde = new THREE.Mesh(new THREE.TorusGeometry(0.086 * s, 0.016 * s, 6, 20), matGorro);
  borde.rotation.x = Math.PI / 2;
  borde.position.y = 0.015 * s;
  cabeza.add(borde);
  const pompon = new THREE.Mesh(new THREE.SphereGeometry(0.03 * s, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }));
  pompon.position.y = 0.105 * s;
  cabeza.add(pompon);
  g.add(cabeza);

  // brazos (hacia los lados, como tomados de la mano)
  const brazos = [-1, 1].map((lado) => {
    const pivote = new THREE.Group();
    pivote.position.set(lado * 0.1 * s, 0.44 * s, 0);
    const brazo = new THREE.Mesh(new THREE.CapsuleGeometry(0.028 * s, 0.15 * s, 4, 8), matAbrigo);
    brazo.position.y = -0.1 * s;
    pivote.add(brazo);
    const mano = new THREE.Mesh(new THREE.SphereGeometry(0.025 * s, 8, 6), matPiel);
    mano.position.y = -0.2 * s;
    pivote.add(mano);
    g.add(pivote);
    return pivote;
  });

  g.userData = { cuerpo, cabeza, brazos, yCuerpo };
  return g;
}

function crearPerro() {
  const g = new THREE.Group();
  const cafe = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.85 });
  const oscuro = new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 0.85 });
  const cuerpo = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.14, 4, 10), cafe);
  cuerpo.rotation.z = Math.PI / 2;
  cuerpo.position.y = 0.11;
  g.add(cuerpo);
  for (const [x, z] of [[-0.07, -0.035], [-0.07, 0.035], [0.07, -0.035], [0.07, 0.035]]) {
    const pata = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.09, 6), oscuro);
    pata.position.set(x, 0.045, z);
    g.add(pata);
  }
  const cabeza = new THREE.Group();
  cabeza.position.set(0.14, 0.18, 0);
  const craneo = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), cafe);
  cabeza.add(craneo);
  const hocico = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), oscuro);
  hocico.position.set(0.05, -0.01, 0);
  cabeza.add(hocico);
  for (const z of [-0.035, 0.035]) {
    const oreja = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), oscuro);
    oreja.scale.set(0.6, 1.4, 0.6);
    oreja.position.set(-0.01, 0.0, z * 1.4);
    cabeza.add(oreja);
  }
  g.add(cabeza);
  const cola = new THREE.Group();
  cola.position.set(-0.13, 0.15, 0);
  const pelo = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.09, 6), cafe);
  pelo.rotation.z = 0.9;
  pelo.position.set(-0.03, 0.03, 0);
  cola.add(pelo);
  g.add(cola);
  g.userData = { cola, cabeza };
  return g;
}
