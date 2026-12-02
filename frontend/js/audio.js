/* =====================================================================
   ESFERA NAVIDEÑA — audio.js
   Música (cajita musical) y efectos con Web Audio API.
   ===================================================================== */

const ARCHIVOS = {
  cajita: "audio/cajita.mp3",       // "Noche de Paz" en cajita musical (dominio público)
  ambiente: "audio/ambiente.mp3",   // viento + ciudad lejana
  encender: "audio/encender.mp3",   // chispitas mágicas
  agitar: "audio/agitar.mp3",       // vidrio + nieve
  fuego: "audio/fuego.mp3",         // fuego artificial
  codigo: "audio/codigo.mp3",       // glitch digital
  campanas: "audio/campanas.mp3",   // cascabeles de trineo
  clic: "audio/clic.mp3",
};

export function crearAudio() {
  let ctx = null;
  let maestro, filtro, busMusica;
  const buffers = {};
  const capas = {};          // músicas sonando en loop
  let silencio = false;

  function contexto() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    maestro = ctx.createGain();
    maestro.gain.value = 0.9;
    maestro.connect(ctx.destination);
    filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 20000;
    filtro.connect(maestro);
    busMusica = ctx.createGain();
    busMusica.connect(filtro);
  }

  return {
    async cargar(progreso = () => {}) {
      contexto();
      const nombres = Object.keys(ARCHIVOS);
      let listos = 0;
      await Promise.all(nombres.map(async (n) => {
        try {
          const r = await fetch(ARCHIVOS[n]);
          buffers[n] = await ctx.decodeAudioData(await r.arrayBuffer());
        } catch (e) {
          console.warn("No se pudo cargar", n, e);
        }
        progreso(++listos / nombres.length);
      }));
    },

    async desbloquear() {
      contexto();
      if (ctx.state !== "running") await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 400))]);
    },

    /** música o ambiente en loop (pueden sonar varias capas a la vez) */
    loop(nombre, volumen = 0.7, fundido = 3) {
      if (!ctx || !buffers[nombre] || capas[nombre]) return;
      const f = ctx.createBufferSource();
      f.buffer = buffers[nombre];
      f.loop = true;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, ctx.currentTime);
      g.gain.linearRampToValueAtTime(volumen, ctx.currentTime + fundido);
      f.connect(g).connect(busMusica);
      f.start();
      capas[nombre] = { f, g };
    },

    efecto(nombre, volumen = 1, velocidad = 1) {
      if (!ctx || !buffers[nombre]) return;
      const f = ctx.createBufferSource();
      f.buffer = buffers[nombre];
      f.playbackRate.value = velocidad;
      const g = ctx.createGain();
      g.gain.value = volumen;
      f.connect(g).connect(maestro);
      f.start();
    },

    /** sonido "dentro de la esfera" (apagado) o normal */
    filtrar(hz, seg = 1.5) {
      if (!ctx) return;
      const t = ctx.currentTime;
      filtro.frequency.cancelScheduledValues(t);
      filtro.frequency.setValueAtTime(filtro.frequency.value, t);
      filtro.frequency.exponentialRampToValueAtTime(hz, t + seg);
    },

    alternarSilencio() {
      if (!ctx) return false;
      silencio = !silencio;
      maestro.gain.setTargetAtTime(silencio ? 0 : 0.9, ctx.currentTime, 0.1);
      return silencio;
    },
  };
}
