# Lector · Conociendo (carpeta `app/`)

App web del sitio Conociendo. Se instala desde el navegador (PWA) y es la misma app que va a las tiendas empaquetada con Capacitor (`tiendas/`, `node construir.mjs`).

## Qué hay

| Carpeta / archivo | Para qué sirve |
|---|---|
| `index.html` | La app: Inicio, Pasaje, Estudio (4 lecturas), Comparación, Manuscritos y fuentes. |
| `sinc.js` | Comparación en modo capítulo sincronizado. |
| `asistente.js` | Pestaña Preguntar (IA vía Netlify, `config.js → ia.proxy`). |
| `palabras.js` | Palabras más frecuentes del capítulo. |
| `diccionarios.js` | Diccionarios por número Strong (Strong, BDB, Thayer, Abbott-Smith, AHLB y temáticos). |
| `registro.js` | Registro previo (nombre, correo, país) vía Netlify. |
| `apertura.js` | Apertura animada. |
| `config.js` | API.Bible (11 versiones en vivo por proxy de Netlify) e IA. |
| `sw.js` | Service worker: subir `lector-vN` en cada cambio. |
| `biblias/` | 26 versiones de dominio público por grupo de libros (`g1`…`g8`). |
| `morfo/` | Hebreo (OSHB), griego (SBL, bizantino, WH) palabra por palabra con Strong y morfología; `lex-h/lex-g`. |
| `lexicos/` | BDB, Thayer, Abbott-Smith, AHLB (inglés y español). |
| `strong/valera/` | RV1909 con números Strong (etiquetado automático propio). |
| `temas/` | Diccionarios temáticos (Easton, Fausset, Hastings, Hawker, Hitchcock, Nave, Smith, Torrey). |
| `paralelos/` | Pasajes paralelos del Treasury of Scripture Knowledge. |
| `estudio/` | Atributos de Dios, perícopas, libros, conteos, concordancias. |

Las fichas Strong en español e inglés están en `../datos/strong-*`.

## Regla de publicación

Lo único vigente es `main`. En cada cambio: subir la versión en `sw.js`, `node construir.mjs` en `tiendas/`, push, Action «Publicar sitio» en verde y comprobar en conociendo.org/app a 390 px.
