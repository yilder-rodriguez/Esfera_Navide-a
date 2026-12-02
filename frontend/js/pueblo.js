/* =====================================================================
   ESFERA NAVIDEÑA — pueblo.js
   Dentro de la esfera: la casa con luces y chimenea, el árbol de
   Navidad gigante, regalos, muñeco de nieve, pinos, farol y humo.
   ===================================================================== */
import * as THREE from "three";
import { gsap } from "gsap";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { PISO } from "./esfera.js";
import { texturaBrillo } from "./motor.js";

const COLORES_LUCES = [0xff3344, 0xffd23f, 0x3bd16f, 0x4aa8ff, 0xff7ad9, 0xffffff].map((c) => new THREE.Color(c));

export function crearPueblo(motor, interior) {
  const estado = { ventanas: 0, lucesArbol: 0, lucesCasa: 0, estrella: 0 };
  const actualizadores = [];

  /* =================================================================
     CASA
     ================================================================= */
  const casa = new THREE.Group();
  casa.position.set(-1.55, PISO + 0.12, -1.0);
  casa.rotation.y = 0.42;
  interior.add(casa);

  const matPared = new THREE.MeshStandardMaterial({ color: 0x8a3b2a, roughness: 0.8 });
  const matMadera = new THREE.MeshStandardMaterial({ color: 0x3d2416, roughness: 0.7 });
  const matTecho = new THREE.MeshStandardMaterial({ color: 0x2b1a1a, roughness: 0.8 });
  const matNieve = new THREE.MeshStandardMaterial({ color: 0xf4f7ff, roughness: 0.9 });

  const paredes = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.35, 1.6), matPared);
  paredes.position.y = 0.675;
  casa.add(paredes);

  // tablas horizontales para que parezca de madera
  for (let i = 0; i < 6; i++) {
    const tabla = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.02, 1.62), matMadera);
    tabla.position.y = 0.12 + i * 0.22;
    casa.add(tabla);
  }

  // techo a dos aguas (prisma) + capa de nieve
  const perfil = new THREE.Shape();
  perfil.moveTo(-1.2, 0);
  perfil.lineTo(0, 0.95);
  perfil.lineTo(1.2, 0);
  perfil.lineTo(-1.2, 0);
  const geoTecho = new THREE.ExtrudeGeometry(perfil, { depth: 1.9, bevelEnabled: false });
  geoTecho.translate(0, 0, -0.95);
  const techo = new THREE.Mesh(geoTecho, matTecho);
  techo.position.y = 1.35;
  casa.add(techo);
  const nieveTecho = new THREE.Mesh(geoTecho, matNieve);
  nieveTecho.scale.set(1.04, 0.62, 1.04);
  nieveTecho.position.y = 1.72;
  casa.add(nieveTecho);

  // chimenea
  const chimenea = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.8, 0.3), new THREE.MeshStandardMaterial({ color: 0x5a2a20, roughness: 0.9 }));
  chimenea.position.set(0.55, 2.05, -0.4);
  casa.add(chimenea);
  const nieveChim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.36), matNieve);
  nieveChim.position.set(0.55, 2.46, -0.4);
  casa.add(nieveChim);

  // puerta + corona navideña
  const puerta = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.75, 0.04), matMadera);
  puerta.position.set(0, 0.38, 0.81);
  casa.add(puerta);
  const corona = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.04, 8, 20), new THREE.MeshStandardMaterial({ color: 0x1f6b2c, roughness: 0.7 }));
  corona.position.set(0, 0.55, 0.84);
  casa.add(corona);
  const lazo = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd0142c }));
  lazo.position.set(0, 0.45, 0.86);
  casa.add(lazo);

  // ventanas con luz cálida
  const matVentana = new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0) });
  const colorVentana = new THREE.Color(2.4, 1.5, 0.6);
  const ventanas = [
    [-0.6, 0.7, 0.81, 0], [0.6, 0.7, 0.81, 0],          // frente
    [1.01, 0.7, 0.2, Math.PI / 2], [-1.01, 0.7, -0.2, -Math.PI / 2],
  ];
  for (const [x, y, z, ry] of ventanas) {
    const v = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), matVentana);
    v.position.set(x, y, z + (ry === 0 ? 0.005 : 0));
    v.rotation.y = ry;
    casa.add(v);
    // marco en cruz
    for (const [w, h] of [[0.46, 0.035], [0.035, 0.46]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), matMadera);
      m.position.copy(v.position);
      m.rotation.y = ry;
      casa.add(m);
    }
  }
  const luzCasa = new THREE.PointLight(0xffa860, 0, 4, 1.5);
  luzCasa.position.set(0, 0.8, 1.4);
  casa.add(luzCasa);

  // luces de colores en el borde del techo
  const lucesTecho = crearBombillos(28, 0.045);
  {
    const m = new THREE.Object3D();
    for (let i = 0; i < 28; i++) {
      const s = i / 27;
      const lado = s < 0.5 ? s * 2 : (s - 0.5) * 2;
      const x = s < 0.5 ? -1.22 + lado * 1.22 : lado * 1.22;
      const y = s < 0.5 ? lado * 0.97 : 0.97 - lado * 0.97;
      m.position.set(x, 1.33 + y, 0.98);
      m.updateMatrix();
      lucesTecho.malla.setMatrixAt(i, m.matrix);
    }
  }
  casa.add(lucesTecho.malla);

  /* ---------- humo de la chimenea ---------- */
  const texHumo = texturaBrillo("rgba(220,225,235,.55)", "rgba(200,205,220,.25)");
  const humo = [];
  for (let i = 0; i < 14; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHumo, transparent: true, depthWrite: false, opacity: 0 }));
    s.userData.fase = i / 14;
    casa.add(s);
    humo.push(s);
  }
  actualizadores.push((dt, t) => {
    for (const s of humo) {
      const k = (t * 0.12 + s.userData.fase) % 1;
      s.position.set(0.55 + Math.sin(k * 6 + s.userData.fase * 10) * 0.12 + k * 0.6, 2.5 + k * 2.2, -0.4 - k * 0.3);
      s.scale.setScalar(0.25 + k * 0.9);
      s.material.opacity = Math.sin(k * Math.PI) * 0.45;
    }
  });

  /* =================================================================
     ÁRBOL DE NAVIDAD
     ================================================================= */
  const arbol = new THREE.Group();
  arbol.position.set(1.75, PISO + 0.15, -0.3);
  interior.add(arbol);

  const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.45, 12), matMadera);
  tronco.position.y = 0.22;
  arbol.add(tronco);

  // 5 pisos de ramas con puntas nevadas (colores por vértice)
  const pisos = [];
  const radioEn = []; // para saber el radio del árbol a cada altura
  const ALTURA = 3.7;
  for (let i = 0; i < 5; i++) {
    const r = 1.25 - i * 0.2;
    const h = 1.25 - i * 0.1;
    const y = 0.35 + i * 0.66;
    const g = new THREE.ConeGeometry(r, h, 28, 4, true);
    const p = g.attributes.position;
    const cols = [];
    const verde = new THREE.Color(0x154d26);
    const verdeClaro = new THREE.Color(0x2f7a3a);
    const blanco = new THREE.Color(0xf2f6ff);
    for (let k = 0; k < p.count; k++) {
      const vy = p.getY(k);
      const ang = Math.atan2(p.getZ(k), p.getX(k));
      // borde de abajo ondulado (como ramas) y un poco hacia afuera
      if (vy < -h / 2 + 0.01) {
        const onda = 1 + 0.12 * Math.sin(ang * 9);
        p.setX(k, p.getX(k) * onda);
        p.setZ(k, p.getZ(k) * onda);
        p.setY(k, vy - 0.08 * Math.abs(Math.sin(ang * 9)));
      }
      const c = verde.clone().lerp(verdeClaro, Math.random() * 0.6);
      if (vy > h * 0.25 && Math.sin(ang * 5 + i) > 0.2) c.lerp(blanco, 0.85);
      if (vy < -h * 0.3 && Math.sin(ang * 7 + i * 2) > 0.5) c.lerp(blanco, 0.7);
      cols.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    g.translate(0, y + h / 2, 0);
    pisos.push(g);
    radioEn.push({ y0: y, y1: y + h, r });
  }
  const ramas = new THREE.Mesh(mergeGeometries(pisos), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
  arbol.add(ramas);

  const radioArbol = (y) => {
    let mejor = 0;
    for (const { y0, y1, r } of radioEn) {
      if (y >= y0 && y <= y1) mejor = Math.max(mejor, r * (1 - (y - y0) / (y1 - y0)));
    }
    return mejor;
  };

  // esferas (adornos) metálicas
  const NB = 55;
  const bolas = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.075, 14, 10),
    new THREE.MeshStandardMaterial({ metalness: 0.9, roughness: 0.15 }),
    NB
  );
  {
    const m = new THREE.Object3D();
    const paleta = [0xc8102e, 0xd4af37, 0x1e5bc6, 0xe8e8f0, 0x8b1fa8].map((c) => new THREE.Color(c));
    for (let i = 0; i < NB; i++) {
      const y = 0.45 + Math.random() * (ALTURA - 0.8);
      const a = Math.random() * Math.PI * 2;
      const r = radioArbol(y) * 0.92 + 0.04;
      m.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      m.scale.setScalar(0.7 + Math.random() * 0.6);
      m.updateMatrix();
      bolas.setMatrixAt(i, m.matrix);
      bolas.setColorAt(i, paleta[i % paleta.length]);
    }
  }
  arbol.add(bolas);

  // luces en espiral
  const NL = 130;
  const lucesArbol = crearBombillos(NL, 0.04);
  {
    const m = new THREE.Object3D();
    for (let i = 0; i < NL; i++) {
      const s = i / (NL - 1);
      const y = 0.45 + s * (ALTURA - 0.55);
      const a = s * Math.PI * 2 * 6.5;
      const r = radioArbol(y) * 0.95 + 0.05;
      m.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      m.updateMatrix();
      lucesArbol.malla.setMatrixAt(i, m.matrix);
    }
  }
  arbol.add(lucesArbol.malla);

  // estrella
  const forma = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.13 : 0.32;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) forma.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else forma.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geoEstrella = new THREE.ExtrudeGeometry(forma, { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 });
  geoEstrella.center();
  const matEstrella = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.2, 0.05) });
  const estrella = new THREE.Mesh(geoEstrella, matEstrella);
  estrella.position.y = ALTURA + 0.32;
  arbol.add(estrella);
  const haloEstrella = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texturaBrillo("rgba(255,245,200,1)", "rgba(255,200,80,.4)"), transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, opacity: 0,
  }));
  haloEstrella.scale.setScalar(1.6);
  haloEstrella.position.y = ALTURA + 0.32;
  arbol.add(haloEstrella);
  const luzEstrella = new THREE.PointLight(0xffd27a, 0, 7, 1.5);
  luzEstrella.position.y = ALTURA;
  arbol.add(luzEstrella);

  // regalos debajo del árbol
  const papeles = [0xc8102e, 0x1e5bc6, 0xd4af37, 0x2e8b57, 0x8b1fa8, 0xffffff];
  const matCinta = new THREE.MeshStandardMaterial({ color: 0xffd23f, metalness: 0.6, roughness: 0.3 });
  for (let i = 0; i < 6; i++) {
    const t = 0.22 + Math.random() * 0.18;
    const caja = new THREE.Mesh(new THREE.BoxGeometry(t, t * 0.85, t), new THREE.MeshStandardMaterial({ color: papeles[i], roughness: 0.5 }));
    const a = (i / 6) * Math.PI * 2 + 0.8;
    caja.position.set(Math.cos(a) * 1.05, t * 0.42 + 0.02, Math.sin(a) * 1.05);
    caja.rotation.y = Math.random() * 3;
    for (const [w, d] of [[t * 1.02, 0.04], [0.04, t * 1.02]]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(w, t * 0.87, d), matCinta);
      caja.add(c);
    }
    arbol.add(caja);
  }

  /* =================================================================
     DECORADO: pinos, muñeco de nieve, farol y camino
     ================================================================= */
  const pinos = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.35, 1.1, 10),
    new THREE.MeshStandardMaterial({ color: 0x1d4d2c, roughness: 0.9 }),
    16
  );
  {
    const m = new THREE.Object3D();
    let k = 0;
    for (let i = 0; i < 40 && k < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 3.4 + Math.random() * 0.9;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (z > 1.2 && Math.abs(x) < 2.2) continue;          // no tapar la vista de la familia
      const esc = 0.7 + Math.random() * 0.7;
      m.position.set(x, PISO + 0.55 * esc + 0.05, z);
      m.scale.setScalar(esc);
      m.updateMatrix();
      pinos.setMatrixAt(k++, m.matrix);
    }
    pinos.count = k;
  }
  interior.add(pinos);

  // muñeco de nieve
  const muneco = new THREE.Group();
  muneco.position.set(-2.75, PISO + 0.12, 1.55);
  muneco.rotation.y = 0.7;
  const matBola = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  [[0.34, 0.3], [0.25, 0.82], [0.18, 1.18]].forEach(([r, y]) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), matBola);
    b.position.y = y;
    muneco.add(b);
  });
  const zanahoria = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.2, 8), new THREE.MeshStandardMaterial({ color: 0xff7a1a }));
  zanahoria.rotation.x = Math.PI / 2;
  zanahoria.position.set(0, 1.18, 0.25);
  muneco.add(zanahoria);
  const sombrero = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.2, 16), new THREE.MeshStandardMaterial({ color: 0x111111 }));
  sombrero.position.y = 1.42;
  muneco.add(sombrero);
  const ala = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 16), sombrero.material);
  ala.position.y = 1.33;
  muneco.add(ala);
  const bufanda = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 20), new THREE.MeshStandardMaterial({ color: 0xc8102e }));
  bufanda.rotation.x = Math.PI / 2;
  bufanda.position.y = 1.02;
  muneco.add(bufanda);
  for (const s of [-1, 1]) {
    const ojo = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), sombrero.material);
    ojo.position.set(s * 0.06, 1.24, 0.16);
    muneco.add(ojo);
    const brazo = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.5, 6), matMadera);
    brazo.position.set(s * 0.38, 0.9, 0);
    brazo.rotation.z = s * 1.0;
    muneco.add(brazo);
  }
  interior.add(muneco);

  // farol
  const farol = new THREE.Group();
  farol.position.set(-0.25, PISO + 0.12, 0.55);
  const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 1.5, 8), new THREE.MeshStandardMaterial({ color: 0x1a1a1f, metalness: 0.7, roughness: 0.4 }));
  poste.position.y = 0.75;
  farol.add(poste);
  const bombillo = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 0.15, 0.08) }));
  bombillo.position.y = 1.55;
  farol.add(bombillo);
  const luzFarol = new THREE.PointLight(0xffc27a, 0, 3.5, 1.5);
  luzFarol.position.y = 1.5;
  farol.add(luzFarol);
  interior.add(farol);

  // camino de la puerta a la familia
  const camino = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.4), new THREE.MeshStandardMaterial({ color: 0xc9d2e6, roughness: 1 }));
  camino.rotation.x = -Math.PI / 2;
  camino.rotation.z = 0.42;
  camino.position.set(-0.95, PISO + 0.27, 0.45);
  interior.add(camino);

  /* =================================================================
     ANIMACIÓN DE LAS LUCES
     ================================================================= */
  actualizadores.push((dt, t) => {
    lucesArbol.actualizar(t, estado.lucesArbol);
    lucesTecho.actualizar(t + 3, estado.lucesCasa);
    matVentana.color.copy(colorVentana).multiplyScalar(estado.ventanas * (0.92 + 0.08 * Math.sin(t * 8) * Math.sin(t * 13)));
    luzCasa.intensity = estado.ventanas * 1.1;
    bombillo.material.color.setRGB(0.2 + estado.ventanas * 2.6, 0.15 + estado.ventanas * 1.8, 0.08 + estado.ventanas * 0.9);
    luzFarol.intensity = estado.ventanas * 0.9;
    const e = estado.estrella;
    matEstrella.color.setRGB(0.25 + e * 3.2, 0.2 + e * 2.4, 0.05 + e * 0.6);
    haloEstrella.material.opacity = e * (0.8 + 0.2 * Math.sin(t * 3));
    luzEstrella.intensity = e * 2.5;
    estrella.rotation.y = t * 0.6;
  });

  motor.alActualizar((dt, t) => { for (const f of actualizadores) f(dt, t); });

  return {
    casa, arbol,
    /** Secuencia mágica: ventanas → luces de la casa → árbol en espiral → estrella */
    encender() {
      const tl = gsap.timeline();
      tl.to(estado, { ventanas: 1, duration: 1.2, ease: "power2.out" })
        .to(estado, { lucesCasa: 1, duration: 1.4, ease: "none" }, "-=0.3")
        .to(estado, { lucesArbol: 1, duration: 3.2, ease: "power1.inOut" }, "-=0.6")
        .to(estado, { estrella: 1, duration: 0.6, ease: "back.out(3)" });
      return tl;
    },
    posicionEstrella: () => estrella.getWorldPosition(new THREE.Vector3()),
  };
}

/* ---------- bombillos que titilan y se encienden en orden ---------- */
function crearBombillos(n, radio) {
  const malla = new THREE.InstancedMesh(new THREE.SphereGeometry(radio, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
  const base = [];
  const fase = [];
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    base.push(COLORES_LUCES[i % COLORES_LUCES.length]);
    fase.push(Math.random() * 6.28);
    malla.setColorAt(i, c.setRGB(0.05, 0.05, 0.05));
  }
  return {
    malla,
    actualizar(t, encendido) {
      const limite = encendido * n;
      for (let i = 0; i < n; i++) {
        const prendida = i < limite ? 1 : 0;
        const tit = 0.55 + 0.45 * Math.sin(t * 2.2 + fase[i]);
        c.copy(base[i]).multiplyScalar(0.05 + prendida * (1.2 + tit * 2.2));
        malla.setColorAt(i, c);
      }
      malla.instanceColor.needsUpdate = true;
    },
  };
}
