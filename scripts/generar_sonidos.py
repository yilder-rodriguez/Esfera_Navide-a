#!/usr/bin/env python3
"""
==============================================================================
  ESFERA NAVIDEÑA — generar_sonidos.py
  Todos los sonidos se crean con matemáticas (síntesis), sin descargar
  nada con derechos de autor.

    cajita.mp3    "Noche de Paz" (Franz Gruber, 1818: dominio público)
                  tocada por una cajita musical, con colchón suave
    ambiente.mp3  viento de invierno + murmullo lejano de ciudad (loop)
    encender.mp3  chispitas mágicas que suben
    agitar.mp3    vidrio + nieve moviéndose
    fuego.mp3     silbido + explosión + crepitar de fuego artificial
    codigo.mp3    glitch digital
    campanas.mp3  cascabeles de trineo
    clic.mp3      botón

  USO:   python scripts/generar_sonidos.py     (requiere numpy y ffmpeg)
==============================================================================
"""
import shutil
import subprocess
import wave
from pathlib import Path

import numpy as np

SR = 44100
SALIDA = Path(__file__).resolve().parent.parent / "frontend" / "audio"
rng = np.random.default_rng(25)


# ----------------------------------------------------------------------------
#  Herramientas básicas
# ----------------------------------------------------------------------------
def tiempo(seg):
    return np.arange(int(seg * SR)) / SR


def nota(nombre):
    """'A3' -> frecuencia en Hz"""
    nombres = {"C": -9, "C#": -8, "D": -7, "D#": -6, "E": -5, "F": -4, "F#": -3,
               "G": -2, "G#": -1, "A": 0, "A#": 1, "B": 2}
    letra, octava = nombre[:-1], int(nombre[-1])
    return 440.0 * 2 ** ((nombres[letra] + (octava - 4) * 12) / 12)


def paso_bajo(x, corte):
    """Filtro paso-bajo de un polo. corte puede ser número o arreglo (filtro que se mueve)."""
    corte = np.broadcast_to(np.asarray(corte, dtype=float), x.shape)
    a = np.exp(-2 * np.pi * corte / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc
        y[i] = acc
    return y


def paso_bajo_rapido(x, corte):
    """Paso-bajo fijo usando FFT (para señales largas)."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (f / corte) ** 4)
    return np.fft.irfft(X, len(x))


def reverb(x, segundos=2.5, mezcla=0.35):
    """Reverb por convolución con ruido que decae (en estéreo)."""
    n = int(segundos * SR)
    t = np.arange(n) / SR
    salida = []
    for canal in range(2):
        ir = rng.standard_normal(n) * np.exp(-t * 4.5 / segundos)
        ir = paso_bajo_rapido(ir, 6000)
        ir /= np.sqrt(np.sum(ir ** 2))
        L = len(x) + n
        y = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L)[: len(x)]
        salida.append(x * (1 - mezcla) + y * mezcla)
    return np.stack(salida, axis=1)


def envolvente(n, ataque, caida):
    e = np.ones(n)
    a = int(ataque * SR)
    c = int(caida * SR)
    if a:
        e[:a] = np.linspace(0, 1, a)
    if c:
        e[-c:] *= np.linspace(1, 0, c) ** 2
    return e


def normalizar(x, pico=0.9):
    m = np.max(np.abs(x))
    return x if m == 0 else x / m * pico


def a_estereo(x):
    return np.stack([x, x], axis=1) if x.ndim == 1 else x


def loop_perfecto(x, cruce=3.0):
    """Mezcla el final con el principio para que el loop no se note."""
    n = int(cruce * SR)
    x = x.copy()
    f = np.linspace(0, 1, n)[:, None] if x.ndim == 2 else np.linspace(0, 1, n)
    x[:n] = x[:n] * f + x[-n:] * (1 - f)
    return x[:-n]


def guardar(nombre, x):
    x = a_estereo(normalizar(x))
    SALIDA.mkdir(parents=True, exist_ok=True)
    wav = SALIDA / f"{nombre}.wav"
    datos = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(datos.tobytes())
    if shutil.which("ffmpeg"):
        mp3 = SALIDA / f"{nombre}.mp3"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav),
                        "-codec:a", "libmp3lame", "-q:a", "3", str(mp3)], check=True)
        wav.unlink()
        print(f"  ✓ {mp3.name}")
    else:
        print(f"  ✓ {wav.name}  (instala ffmpeg para tener .mp3)")


# ----------------------------------------------------------------------------
#  Instrumentos
# ----------------------------------------------------------------------------
def cajita_nota(f, dur=2.6, fuerza=1.0):
    """Cajita musical: púa metálica con armónicos inarmónicos y caída rápida."""
    t = tiempo(dur)
    x = (np.sin(2 * np.pi * f * t) * np.exp(-t * 2.2)
         + 0.45 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t * 3.5)
         + 0.22 * np.sin(2 * np.pi * f * 4.07 * t) * np.exp(-t * 6)
         + 0.12 * np.sin(2 * np.pi * f * 5.93 * t) * np.exp(-t * 9))
    x += rng.standard_normal(len(t)) * np.exp(-t * 120) * 0.05     # "tic" de la púa
    return x * fuerza * envolvente(len(t), 0.002, 0.2)


def pad(frecuencias, dur, brillo=0.6):
    t = tiempo(dur)
    x = np.zeros_like(t)
    for f in frecuencias:
        for desafine in (-0.12, 0.0, 0.14):
            ff = f * 2 ** (desafine / 12)
            fase = rng.uniform(0, 2 * np.pi)
            x += np.sin(2 * np.pi * ff * t + fase) + 0.3 * brillo * np.sin(2 * np.pi * 2 * ff * t + fase)
    return x * envolvente(len(t), dur * 0.3, dur * 0.4)


def mezclar_en(destino, sonido, inicio):
    i = int(inicio * SR)
    fin = min(len(destino), i + len(sonido))
    destino[i:fin] += sonido[: fin - i]


# ----------------------------------------------------------------------------
#  Sonidos
# ----------------------------------------------------------------------------
# "Noche de Paz" en 6/8. Cada nota: (nombre, duración en corcheas)
NOCHE_DE_PAZ = [
    ("G4", 3), ("A4", 1), ("G4", 2), ("E4", 6),
    ("G4", 3), ("A4", 1), ("G4", 2), ("E4", 6),
    ("D5", 4), ("D5", 2), ("B4", 6),
    ("C5", 4), ("C5", 2), ("G4", 6),
    ("A4", 4), ("A4", 2), ("C5", 3), ("B4", 1), ("A4", 2),
    ("G4", 3), ("A4", 1), ("G4", 2), ("E4", 6),
    ("A4", 4), ("A4", 2), ("C5", 3), ("B4", 1), ("A4", 2),
    ("G4", 3), ("A4", 1), ("G4", 2), ("E4", 6),
    ("D5", 4), ("D5", 2), ("F5", 3), ("D5", 1), ("B4", 2),
    ("C5", 6), ("E5", 6),
    ("C5", 3), ("G4", 1), ("E4", 2), ("G4", 3), ("F4", 1), ("D4", 2),
    ("C4", 12),
]
# acordes por compás (6 corcheas cada uno)
ACORDES = ["C", "C", "C", "C", "G", "G", "C", "C", "F", "F", "C", "C", "F", "F", "C", "C", "G", "G", "C", "C", "C", "G", "C", "C"]
NOTAS_ACORDE = {"C": ["C3", "G3", "E4"], "G": ["G2", "D3", "B3"], "F": ["F2", "C3", "A3"]}


def cajita():
    corchea = 0.3
    total = sum(d for _, d in NOCHE_DE_PAZ) * corchea + 4
    x = np.zeros(int(total * SR))
    t = 0.0
    for n, d in NOCHE_DE_PAZ:
        mezclar_en(x, cajita_nota(nota(n) * 2, 3.0, 0.9), t)
        t += d * corchea
    # acompañamiento: arpegio suave de cajita + colchón
    for i, a in enumerate(ACORDES):
        notas = NOTAS_ACORDE[a]
        base = i * 6 * corchea
        for k, n in enumerate([notas[0], notas[1], notas[2], notas[1]]):
            mezclar_en(x, cajita_nota(nota(n) * 2, 2.2, 0.28), base + k * 1.5 * corchea)
        mezclar_en(x, pad([nota(n) for n in notas], 6 * corchea + 2) * 0.05, base)
    x = paso_bajo_rapido(x, 7500)
    return loop_perfecto(reverb(normalizar(x), 3.2, 0.42), 2.5)


def ambiente():
    dur = 30
    t = tiempo(dur + 3)
    viento = paso_bajo_rapido(rng.standard_normal(len(t)), 500)
    viento *= 0.55 + 0.45 * np.sin(2 * np.pi * 0.05 * t + 1) * np.sin(2 * np.pi * 0.13 * t)
    silbido = paso_bajo_rapido(rng.standard_normal(len(t)), 2200) - paso_bajo_rapido(rng.standard_normal(len(t)), 1400)
    silbido *= (0.5 + 0.5 * np.sin(2 * np.pi * 0.08 * t)) * 0.25
    ciudad = paso_bajo_rapido(rng.standard_normal(len(t)), 180) * 0.6
    x = normalizar(viento) * 0.7 + normalizar(silbido) * 0.2 + normalizar(ciudad) * 0.35
    return loop_perfecto(reverb(normalizar(x), 2.5, 0.3), 3)


def encender():
    dur = 4.0
    x = np.zeros(int(dur * SR))
    escala = ["C5", "E5", "G5", "B5", "C6", "E6", "G6", "C7"]
    for i in range(26):
        f = nota(escala[min(len(escala) - 1, i // 3)]) * (1 + rng.uniform(-0.004, 0.004))
        mezclar_en(x, cajita_nota(f, 1.6, 0.35 + 0.02 * i), 0.08 * i + rng.uniform(0, 0.03))
    tt = tiempo(dur)
    shimmer = paso_bajo_rapido(rng.standard_normal(len(tt)), 9000) - paso_bajo_rapido(rng.standard_normal(len(tt)), 5000)
    x[: len(tt)] += shimmer * np.sin(np.pi * tt / dur) ** 2 * 0.08
    return reverb(normalizar(x), 2.8, 0.45)


def agitar():
    dur = 1.6
    t = tiempo(dur)
    sacudida = np.zeros_like(t)
    for i in range(6):
        inicio = 0.12 * i
        tt = np.clip(t - inicio, 0, None)
        sacudida += (t >= inicio) * paso_bajo_rapido(rng.standard_normal(len(t)), 6000) * np.exp(-tt * 18) * (1 - i / 7)
    vidrio = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in [(2350, 3), (3710, 4), (5230, 6)]) * 0.08
    return reverb(normalizar(sacudida + vidrio), 1.5, 0.3)


def fuego():
    dur = 4.5
    t = tiempo(dur)
    x = np.zeros_like(t)
    # boom
    tt = np.clip(t - 0.05, 0, None)
    x += np.sin(2 * np.pi * (40 + 60 * np.exp(-tt * 12)) * tt) * np.exp(-tt * 3) * 0.9
    x += paso_bajo_rapido(rng.standard_normal(len(t)), 1500) * np.exp(-tt * 6) * 0.8
    # crepitar
    chispas = (rng.random(len(t)) < 0.004) * rng.standard_normal(len(t)) * np.exp(-np.clip(t - 0.3, 0, None) * 1.2) * (t > 0.3)
    x += paso_bajo_rapido(chispas, 7000) * 3
    return reverb(normalizar(np.tanh(x * 1.5)), 2.8, 0.35)


def codigo():
    dur = 1.4
    t = tiempo(dur)
    x = np.zeros_like(t)
    for i in range(18):
        inicio = rng.uniform(0, 1.0)
        f = rng.choice([440, 660, 880, 1320, 1760, 2640])
        largo = rng.uniform(0.02, 0.08)
        tt = t - inicio
        on = (tt >= 0) & (tt < largo)
        x += on * np.sign(np.sin(2 * np.pi * f * tt)) * 0.3       # onda cuadrada tipo 8 bits
    barrido = np.sin(2 * np.pi * np.cumsum(200 + 1800 * (t / dur) ** 2) / SR) * np.exp(-t * 1.5) * 0.4
    return reverb(normalizar(paso_bajo_rapido(x + barrido, 6000)), 1.0, 0.25)


def campanas():
    """Cascabeles de trineo: muchos golpecitos metálicos agudos."""
    dur = 3.0
    x = np.zeros(int(dur * SR))
    for i in range(40):
        inicio = (i // 4) * 0.22 + rng.uniform(0, 0.05)
        t = tiempo(0.5)
        f = rng.uniform(3000, 5200)
        golpe = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (25 + 8 * k)) / k for k in (1, 1.51, 2.27))
        mezclar_en(x, golpe * rng.uniform(0.4, 1.0), inicio)
    return reverb(normalizar(x), 1.8, 0.35)


def clic():
    t = tiempo(0.4)
    x = np.sin(2 * np.pi * 1568 * t) * np.exp(-t * 16) + 0.4 * np.sin(2 * np.pi * 2349 * t) * np.exp(-t * 22)
    return reverb(normalizar(x), 0.8, 0.3)


if __name__ == "__main__":
    print(f"Generando sonidos en {SALIDA} ...")
    for nombre, f in [("clic", clic), ("agitar", agitar), ("codigo", codigo), ("campanas", campanas),
                      ("fuego", fuego), ("encender", encender), ("ambiente", ambiente), ("cajita", cajita)]:
        guardar(nombre, f())
    print("Listo ✦")
