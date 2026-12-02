<div align="center">

# 🎄 Esfera Navideña

### *Una Navidad entera dentro de una bola de cristal… en medio de una ciudad que se enciende.*

Una esfera de nieve gigante en 3D con una casa, una familia, un árbol iluminado y su perrito.
Alrededor, una ciudad nevada con miles de ventanas, carros, aurora boreal y fuegos artificiales.
Con un toque, **todo se convierte en código** que cae como lluvia. 💻❄️

<br />

[![Ver en vivo](https://img.shields.io/badge/🎄_Ver_en_vivo-e23b4e?style=for-the-badge)](https://yilder-rodriguez.github.io/Esfera_Navide-a/)
[![Con tu familia](https://img.shields.io/badge/✦_Con_el_nombre_de_tu_familia-2fbf6b?style=for-the-badge)](https://yilder-rodriguez.github.io/Esfera_Navide-a/?familia=Rodr%C3%ADguez)

![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white)
![GLSL](https://img.shields.io/badge/GLSL-5586A4?style=flat-square&logo=opengl&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![Bash](https://img.shields.io/badge/Bash-4EAA25?style=flat-square&logo=gnubash&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)

<br />

<img src="docs/capturas/esfera.jpg" width="90%" alt="La esfera navideña en medio de la ciudad" />

</div>

---

## ✨ Qué tiene

| | |
|---|---|
| 🔮 **La esfera** | Vidrio con reflejos, pedestal de madera con aros dorados y una **placa grabada** con el nombre de la familia. |
| 🏠 **La casa** | Ventanas con luz cálida, luces de colores en el techo, corona en la puerta y humo saliendo de la chimenea. |
| 👨‍👩‍👧‍👦 **La familia** | Papá, mamá y dos niños con gorros, bufandas y mejillas rosadas, tomados de la mano. Los niños saltan de emoción. Hay un perrito que mueve la cola. |
| 🎄 **El árbol** | 5 pisos de ramas nevadas, 55 esferas metálicas, 130 luces en espiral que titilan, regalos y una estrella dorada que gira. |
| ☃️ **Detalles** | Muñeco de nieve, pinos, farol y camino, todo dentro del cristal. |
| ❄️ **Nieve de verdad** | Dentro de la esfera la nieve cae y **se arremolina cuando la agitas**. En el celular la puedes agitar moviéndolo. |
| 🌆 **La ciudad** | Hasta 1.600 edificios con ventanas que **se encienden en ondas** desde la esfera hacia afuera, avenidas con carros, faroles y nieve. |
| 🌌 **El cielo** | Aurora boreal animada y estrellas que titilan. |
| 🎆 **Fuegos artificiales** | Cohetes que suben y explotan en esferas y anillos de colores, con sonido. |
| 💻 **Modo código** | Toda la escena se convierte en **caracteres de código** que caen como lluvia, conservando los colores. |
| ⏳ **Cuenta regresiva** | En vivo hasta el 25 de diciembre. Ese día lanza fuegos artificiales solo. |
| 🎵 **Música** | *Noche de Paz* (1818, dominio público) en **cajita musical**, generada con Python. |

<div align="center">
<img src="docs/capturas/familia.jpg" width="49%" alt="La familia frente a la casa" />
<img src="docs/capturas/codigo.jpg" width="49%" alt="Modo código" />
<img src="docs/capturas/ciudad.jpg" width="49%" alt="La ciudad" />
<img src="docs/capturas/fuegos.jpg" width="49%" alt="Fuegos artificiales" />
</div>

<div align="center">
<img src="docs/capturas/movil.jpg" width="30%" alt="En el celular" />
<img src="docs/capturas/movil-casa.jpg" width="30%" alt="Dentro de la esfera en el celular" />
</div>

---

## 💌 Personalizarlo para una familia

Agrega `?familia=` al link y el nombre sale grabado en la placa dorada:

```
https://yilder-rodriguez.github.io/Esfera_Navide-a/?familia=Rodríguez
```

## 🚀 Correrlo en tu PC

```bash
bash scripts/iniciar.sh
```

Se abre solo en el navegador. Para poner el nombre de la familia en la placa:

```bash
bash scripts/iniciar.sh "Rodríguez"
```

Si lo prefieres, también puedes abrir `frontend/index.html` con **Live Server** en VS Code. Para la placa, agrega `?familia=Rodríguez` al final de la dirección.

> Necesita internet, porque Three.js y GSAP se cargan desde un CDN.

## 🎮 Controles

| Acción | PC | Celular |
|---|---|---|
| Girar alrededor | Arrastrar | Arrastrar |
| Acercar / alejar | Rueda del mouse | Pellizcar |
| ❄️ Agitar la esfera | Barra espaciadora o doble clic | **Mover el celular** o doble toque |
| 💻 Modo código | Tecla `C` | Botón Código |
| 🎆 Fuegos artificiales | Tecla `F` | Botón Fuegos |
| 🏠 Entrar a la esfera | Botón Casa | Botón Casa |
| 🌆 Ver toda la ciudad | Botón Ciudad | Botón Ciudad |

---

## 🧩 Tecnologías

| Lenguaje | Archivo | Para qué |
|---|---|---|
| **GLSL** | `js/shaders.js` | Cielo con aurora, ventanas de hasta 1.600 edificios, nieve, vidrio, fuegos y el **modo código** (post-proceso) |
| **JavaScript** | `js/*.js` | Escena Three.js, animaciones (GSAP), audio (Web Audio API) y cuenta regresiva |
| **HTML5 / CSS3** | `frontend/` | Intro, controles con efecto vidrio y diseño responsive |
| **Python** | `scripts/generar_sonidos.py` | Síntesis de **todos los sonidos**: cajita musical, viento, cascabeles, fuegos, glitch |
| **Bash** | `scripts/iniciar.sh` | Levantar todo con un comando |
| **YAML** | `.github/workflows/pages.yml` | Publicar en GitHub Pages |

## 📁 Estructura

```
frontend/
├── index.html
├── css/estilos.css
├── audio/*.mp3          ← generados con Python
└── js/
    ├── main.js          ← director: intro, encendido, controles
    ├── motor.js         ← renderer, cámara, bloom, modo código
    ├── shaders.js       ← todo el GLSL
    ├── esfera.js        ← vidrio, pedestal, placa, nieve interior, agitar
    ├── pueblo.js        ← casa, árbol, regalos, muñeco de nieve, farol, humo
    ├── familia.js       ← familia y perrito animados
    ├── ciudad.js        ← cielo, edificios, avenidas, carros, nieve exterior
    ├── fuegos.js        ← fuegos artificiales
    ├── cuenta.js        ← cuenta regresiva a Navidad
    └── audio.js         ← música y efectos
scripts/
├── iniciar.sh
└── generar_sonidos.py
```

## 🌐 Publicarlo

1. Sube la carpeta a un repositorio de GitHub.
2. En **Settings → Pages → Source**, elige **GitHub Actions**.
3. Haz `push` a `main` y queda en vivo en **https://yilder-rodriguez.github.io/Esfera_Navide-a/**

---

<div align="center">

Hecho con ❤️ y mucho código por **Yilder Rodriguez** · CodeFusion YD

*¡Feliz Navidad! 🎄*

</div>
