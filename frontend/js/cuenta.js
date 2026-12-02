/* =====================================================================
   ESFERA NAVIDEÑA — cuenta.js
   Cuenta regresiva en vivo hasta el 25 de diciembre (hora local).
   El 24 a medianoche lanza fuegos artificiales automáticamente.
   ===================================================================== */

export function iniciarCuentaRegresiva(el, alLlegar = () => {}) {
  let celebrado = false;

  function objetivo(ahora) {
    const anio = ahora.getMonth() === 11 && ahora.getDate() > 25 ? ahora.getFullYear() + 1 : ahora.getFullYear();
    return new Date(anio, 11, 25, 0, 0, 0);
  }

  function tic() {
    const ahora = new Date();
    if (ahora.getMonth() === 11 && ahora.getDate() === 25) {
      el.innerHTML = `<b>¡Feliz Navidad!</b> 🎄`;
      if (!celebrado) {
        celebrado = true;
        alLlegar();
        setInterval(alLlegar, 25000);
      }
      return;
    }
    const falta = objetivo(ahora) - ahora;
    const d = Math.floor(falta / 864e5);
    const h = Math.floor((falta % 864e5) / 36e5);
    const m = Math.floor((falta % 36e5) / 6e4);
    const s = Math.floor((falta % 6e4) / 1e3);
    const dos = (n) => String(n).padStart(2, "0");
    el.innerHTML = `Faltan <b>${d}</b>d <b>${dos(h)}</b>h <b>${dos(m)}</b>m <b>${dos(s)}</b>s para Navidad`;
  }
  tic();
  setInterval(tic, 1000);
}
