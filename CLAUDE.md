# Parasol: contexto

Parasol de parabrisas (130 x 60 cm) que se escanea con el teléfono. Los 100 x 60 cm de la izquierda son la imagen de tracking; la columna derecha lleva marca y QR. **Al abrirse se pliega el cartón entero, columna incluida**, y el auto va centrado en los 130 cm para que el volante coincida con el de un auto real (`openingX` y `board` en `worlds.json`; `carton.png` completa lo que la cámara no llegó a ver). Salió de MiniWorlds (`D:/Claude/MiniWorlds`), donde están los fundamentos del motor AR.

- **La URL está impresa en el QR:** https://nicolas-wall.github.io/parasol/ . No renombrar el repositorio ni mover `index.html`. El repositorio es público a propósito: GitHub Pages gratis lo exige.
- **Dos mundos, un solo QR:** `auto` (agua, "Acá adentro está todo bien.") y `fuego` ("Tranqui, es la calefacción."). Comparten modelo y luces horneadas: `fuego` los lee de `../auto/`, y los dos llevan el mismo `updatedAt` para que se bajen una sola vez. `sizeBytes` es lo que baja una visita con los dos.
- **La marca es Sancor Seguros, como propuesta no oficial:** la portada, el texto al pie y las hojas A4 lo aclaran, y el sitio lleva `noindex`. No sacar esas aclaraciones sin autorización de la aseguradora. La marca se cambia en `tools/arte.py`, en `log` de `auto.js` y `fuego.js`, y en `index.html`. "Según el plan" es a propósito: no todas sus pólizas cubren incendio, granizo e inundación.
- **El marcador de `auto` no lleva marca:** las hojas viejas impresas con "Boya" siguen abriendo el agua.
- **El cartón real se pliega en 4 y queda en zigzag:** `rastreo.js` ajusta, junto con la homografía, cuánto sobresale cada pliegue (`board.folds` en `worlds.json`). Un rastreo de imagen plana deja de agarrar con 5° de pliegue. Medido con cámara simulada: firme hasta 15° por paño; a 20° falla a ratos. `Tracker.board()` devuelve el plano medio del cartón entero, y el hueco, las hojas y los chorros copian el zigzag.
- **Troquel** (muesca del espejo, 4 manijas, puntas redondeadas): está en `tools/arte.py` y repetido en `HOLES` de `js/parasol.js`; si cambia uno, cambia el otro. Medidas estimadas de una foto: confirmarlas con el fabricante. La segunda hoja de `parasol-imprenta.pdf` lo muestra.
- La animación dobla el cartón por sus pliegues reales (`FOLDS = 2` por lado). El parabrisas refleja y está inclinado; `auto.js` acompaña el ángulo de la mirada para que no se vea solo el techo.
- Unidades: ancho de la imagen de tracking = 1.
- **Ritmo:** tiene que atrapar en los primeros segundos y llegar rápido al remate. Se abre ya medio inundado, el pez salta hacia afuera, pregunta a los 4 s y marca a los 7 s; lo contemplativo va después (`T` en `auto.js`).
- El modelo se baja al activar la cámara, no al encontrar la imagen: hay un solo mundo y así no se espera.
- El auto se mira desde afuera: del espejo se ve la carcasa, nunca el vidrio.

## Parámetros
`?ver` sin cámara (`&c=fuego` para el segundo mundo), `&seg=24` congela la historia en ese segundo, `&pliegue=10` muestra el cartón en zigzag, `&hora=22` fuerza la hora, `&fps` muestra los cuadros por segundo.

## Rehacer
1. `python tools/arte.py <trabajo>`: imagen, PDF, tela de asientos y carteles.
2. `blender -b -P tools/build.py -- <trabajo> dia noche export`: modelo y luz horneada.
3. `python tools/texturas.py <trabajo>` y `python tools/sonidos.py <trabajo>`.
4. Si cambió la imagen: servir en localhost, abrir `tools/compilar.html` y guardar `mundos/parasol.mind`.
5. Subir `updatedAt` en `mundos/worlds.json`, o los teléfonos usan los archivos viejos.
