# Parasol: contexto

Parasol de parabrisas (130 x 60 cm) que se escanea con el teléfono. Los 100 x 60 cm de la izquierda son la imagen de tracking; la columna derecha lleva marca y QR. **Al abrirse se pliega el cartón entero, columna incluida**, y el auto va centrado en los 130 cm para que el volante coincida con el de un auto real (`openingX` y `board` en `worlds.json`; `carton.png` completa lo que la cámara no llegó a ver). Salió de MiniWorlds (`D:/Claude/MiniWorlds`), donde están los fundamentos del motor AR.

- **La URL está impresa en el QR:** https://nicolas-wall.github.io/parasol/ . No renombrar el repositorio ni mover `index.html`. El repositorio es público a propósito: GitHub Pages gratis lo exige.
- **La marca "Boya" es ficticia.** Se cambia en `tools/arte.py`, en `log` de `mundos/auto/auto.js` y en los textos de `index.html`.
- **El cartón va plano y rígido:** el tracking es planar. El parabrisas refleja y está inclinado; `auto.js` acompaña el ángulo de la mirada para que no se vea solo el techo.
- Unidades: ancho de la imagen de tracking = 1.
- **Ritmo:** tiene que atrapar en los primeros segundos y llegar rápido al remate. Se abre ya medio inundado, el pez salta hacia afuera, pregunta a los 4 s y marca a los 7 s; lo contemplativo va después (`T` en `auto.js`).
- El modelo se baja al activar la cámara, no al encontrar la imagen: hay un solo mundo y así no se espera.
- El auto se mira desde afuera: del espejo se ve la carcasa, nunca el vidrio.

## Parámetros
`?ver` sin cámara, `&seg=24` congela la historia en ese segundo, `&hora=22` fuerza la hora, `&fps` muestra los cuadros por segundo.

## Rehacer
1. `python tools/arte.py <trabajo>`: imagen, PDF, tela de asientos y carteles.
2. `blender -b -P tools/build.py -- <trabajo> dia noche export`: modelo y luz horneada.
3. `python tools/texturas.py <trabajo>` y `python tools/sonidos.py <trabajo>`.
4. Si cambió la imagen: servir en localhost, abrir `tools/compilar.html` y guardar `mundos/parasol.mind`.
5. Subir `updatedAt` en `mundos/worlds.json`, o los teléfonos usan los archivos viejos.
