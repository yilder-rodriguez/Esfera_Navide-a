/* =====================================================================
   ESFERA NAVIDEÑA — main.js
   Director: carga todo, intro, encendido mágico, controles,
   cuenta regresiva, modo código, agitar (botón o moviendo el celular).
   ===================================================================== */
import * as THREE from "three";
import { gsap } from "gsap";
import { crearMotor, detectarCalidad } from "./motor.js";
import { crearCiudad } from "./ciudad.js";
import { crearEsfera } from "./esfera.js";
import { crearPueblo } from "./pueblo.js";
import { crearFamilia } from "./familia.js";
import { crearFuegos } from "./fuegos.js";
import { crearAudio } from "./audio.js";
import { iniciarCuentaRegresiva } from "./cuenta.js";

const $ = (s) => document.querySelector(s);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- vistas de cámara ---------- */
const VISTAS = {
  inicio: { pos: [0, 60, 140], obj: [0, -0.5, 0] },
  esfera: { pos: [0, 2.2, 17], obj: [0, -0.8, 0], min: 9, max: 60 },
  casa: { pos: [0.9, -2.5, 3.1], obj: [-1.0, -2.85, -0.4], min: 0.6, max: 5 },
  ciudad: { pos: [0, 62, 135], obj: [0, 2, 0], min: 30, max: 240 },
};

/* ---------- datos opcionales por URL: ?familia=Rodríguez ---------- */
const q = new URLSearchParams(location.search);
const familia = (q.get("familia") || "").replace(/\s+/g, " ").trim().slice(0, 30);
const textoPlaca = familia ? `Feliz Navidad · Familia ${familia}` : "Feliz Navidad";

const calidad = detectarCalidad();
const audio = crearAudio();
let motor, ciudad, esfera, pueblo, fuegos;
let vista = "inicio";
let modoCodigo = false;

async function iniciar() {
  const barra = $("#barra");
  const porcentaje = $("#porcentaje");
  const progreso = (v) => {
    barra.style.transform = `scaleX(${v})`;
    porcentaje.textContent = `${Math.round(v * 100)}%`;
  };
  try {
    if (familia) $("#introFamilia").textContent = `para la familia ${familia}`;
    motor = crearMotor($("#lienzo"), calidad);
    ciudad = crearCiudad(motor, calidad);
    progreso(0.15);
    esfera = crearEsfera(motor, calidad, textoPlaca);
    pueblo = crearPueblo(motor, esfera.interior);
    crearFamilia(motor, esfera.interior);
    fuegos = crearFuegos(motor, () => audio.efecto("fuego", 0.55, 0.85 + Math.random() * 0.3));
    progreso(0.35);
    motor.renderer.compile(motor.scene, motor.camera);
    progreso(0.45);
    await audio.cargar((v) => progreso(0.45 + v * 0.55));
    progreso(1);
    prepararControles();
    iniciarCuentaRegresiva($("#cuenta"), () => fuegos.show(10));
    await esperar(300);
    $("#intro").classList.add("listo");
  } catch (e) {
    console.error(e);
    porcentaje.textContent = "Error al cargar. Ábrelo con un servidor local (lee el README).";
  }
}

/* ---------- entrar: la secuencia mágica ---------- */
async function entrar() {
  await audio.desbloquear();
  audio.efecto("clic", 0.6);
  audio.loop("ambiente", 0.45, 4);
  $("#intro").classList.add("saliendo");
  setTimeout(() => $("#intro").remove(), 1500);

  await irA("esfera", 5.5, "power3.inOut");

  decir("Esta Navidad…", 2200);
  await esperar(900);
  audio.efecto("encender", 0.9);
  pueblo.encender();
  await esperar(2400);
  audio.loop("cajita", 0.75, 3);
  decir("…en cada ventana hay una familia esperándola.", 3200);
  await esperar(1800);
  ciudad.encender(7);
  audio.efecto("campanas", 0.7);
  await esperar(3200);
  fuegos.show(7);
  $("#hud").classList.remove("oculto");
  motor.controls.autoRotate = true;
  motor.controls.autoRotateSpeed = 0.35;
}

/* ---------- controles ---------- */
function prepararControles() {
  $("#btnEntrar").addEventListener("click", entrar, { once: true });

  $("#btnAgitar").addEventListener("click", async () => {
    await pedirPermisoMovimiento();
    agitar();
  });
  $("#btnCasa").addEventListener("click", () => irA(vista === "casa" ? "esfera" : "casa"));
  $("#btnCiudad").addEventListener("click", () => irA(vista === "ciudad" ? "esfera" : "ciudad"));
  $("#btnFuegos").addEventListener("click", () => fuegos.show(8));
  $("#btnCodigo").addEventListener("click", alternarCodigo);
  $("#btnSonido").addEventListener("click", () => {
    $("#btnSonido").querySelector("span").textContent = audio.alternarSilencio() ? "🔇" : "🔊";
  });

  // teclado (PC)
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (e.key === " ") agitar();
    if (e.key.toLowerCase() === "c") alternarCodigo();
    if (e.key.toLowerCase() === "f") fuegos.show(8);
  });

  // doble toque sobre la escena = agitar
  $("#lienzo").addEventListener("dblclick", agitar);
}

let ultimaAgitada = 0;
function agitar() {
  const ahora = performance.now();
  if (ahora - ultimaAgitada < 900 || !esfera) return;
  ultimaAgitada = ahora;
  esfera.agitar();
  audio.efecto("agitar", 0.9, 0.9 + Math.random() * 0.2);
  motor.temblar(0.15);
}

/* agitar moviendo el celular de verdad */
let escuchandoMovimiento = false;
async function pedirPermisoMovimiento() {
  if (escuchandoMovimiento) return;
  try {
    if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
      if ((await DeviceMotionEvent.requestPermission()) !== "granted") return;
    }
  } catch { return; }
  escuchandoMovimiento = true;
  window.addEventListener("devicemotion", (e) => {
    const a = e.acceleration || e.accelerationIncludingGravity;
    if (!a) return;
    const fuerza = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
    if (fuerza > (e.acceleration ? 14 : 24)) agitar();
  });
}

async function alternarCodigo() {
  modoCodigo = !modoCodigo;
  audio.efecto("codigo", 0.8);
  gsap.to(motor.post.codigo.uCodigo, { value: modoCodigo ? 1 : 0, duration: 1.4, ease: "power2.inOut" });
  $("#btnCodigo").classList.toggle("activo", modoCodigo);
  if (modoCodigo) decir("Navidad.exe — compilando recuerdos…", 2400, "codigo");
}

async function irA(nombre, duracion = 3, ease = "power3.inOut") {
  const v = VISTAS[nombre];
  vista = nombre;
  // en pantallas verticales (celular) la cámara se aleja para que quepa la esfera
  const k = motor.camera.aspect < 0.8 ? { esfera: 1.85, ciudad: 1.35, casa: 1.15 }[nombre] || 1 : 1;
  const obj = new THREE.Vector3(...v.obj);
  const pos = new THREE.Vector3(...v.pos).sub(obj).multiplyScalar(k).add(obj);
  motor.controls.autoRotate = false;
  for (const b of document.querySelectorAll(".boton-hud")) b.classList.remove("activo");
  if (nombre === "casa") $("#btnCasa").classList.add("activo");
  if (nombre === "ciudad") $("#btnCiudad").classList.add("activo");
  $("#btnCodigo").classList.toggle("activo", modoCodigo);
  // dentro de la esfera hay luces muy cerca: se baja el resplandor para que no encandile
  gsap.to(motor.bloom, { strength: nombre === "casa" ? 0.35 : 0.85, duration: duracion });
  await motor.volar(pos, obj, { duracion, ease, min: v.min, max: v.max * k });
  if (nombre !== "casa") motor.controls.autoRotate = true;
}

/* ---------- textos ---------- */
async function decir(texto, ms = 2500, clase = "") {
  const caja = $("#narrativa");
  const p = document.createElement("p");
  p.className = `frase ${clase}`;
  caja.replaceChildren(p);
  requestAnimationFrame(() => p.classList.add("visible"));
  for (let i = 1; i <= texto.length; i++) {
    p.textContent = texto.slice(0, i);
    await esperar(/[.,…—]/.test(texto[i - 1]) ? 200 : 45);
  }
  await esperar(ms);
  p.classList.remove("visible");
  await esperar(900);
  if (p.parentNode) p.remove();
}

iniciar();
