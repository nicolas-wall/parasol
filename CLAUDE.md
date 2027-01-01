# Parasol: contexto

Parasol de parabrisas (130 x 60 cm) que se escanea con el teléfono. Los 100 x 60 cm de la izquierda son la imagen de tracking; la columna derecha lleva marca y QR. **Al abrirse se pliega el cartón entero, columna incluida**, y el auto va centrado en los 130 cm para que el volante coincida con el de un auto real (`openingX` y `board` en `worlds.json`; `carton.png` completa lo que la cámara no llegó a ver). Salió de MiniWorlds (`D:/Claude/MiniWorlds`), donde están los fundamentos del motor AR.

- **La URL está impresa en el QR:** https://nicolas-wall.github.io/parasol/ . No renombrar el repositorio ni mover `index.html`. El repositorio es público a propósito: GitHub Pages gratis lo exige.
- **Dos clientes, tres mundos:** `auto` y `fuego` son la propuesta para la aseguradora; `lavado` es para un lavadero (nombre de muestra, "Tu lavadero") y no lleva nada de Sancor. Su QR es `mundos/lavado/qr.png` y abre `?c=lavado`: portada propia y solo ese mundo. El QR común sigue abriendo los tres, por las hojas viejas. Cada marca está en `brand` de `worlds.json`.
- **Modelo compartido:** `auto` (agua, "Acá adentro está todo bien."), `fuego` ("Tranqui, es la calefacción.") y `lavado` ("Lavame, hay premio."). Comparten modelo y luces horneadas: los otros los leen de `../auto/`, y todos llevan el mismo `updatedAt` para que se bajen una sola vez. `sizeBytes` es lo que baja una visita con todos.
- **La marca de agua y fuego es Sancor Seguros, como propuesta no oficial:** la portada, el texto al pie y las hojas A4 lo aclaran, y el sitio lleva `noindex`. No sacar esas aclaraciones sin autorización de la aseguradora. La marca se cambia en `tools/arte.py`, en `log` de `auto.js` y `fuego.js`, y en `brand` de `worlds.json`. La del lavadero: `LAVADERO` y `AZUL` en `arte.py`, `brand` del mundo, `log` de `lavado.js` y `NEGOCIO` en `premio.gs`. "Según el plan" es a propósito: no todas sus pólizas cubren incendio, granizo e inundación.
- **La raspadita (`lavado`) se toca:** un mundo que se limpia expone `wipe(x, y, start)`, `hint()` y `won()`; `index.html` lleva el dedo al plano del vidrio. La mugre es un canvas (blanco = limpio, verde = escrito). Al 50% el limpiaparabrisas termina solo. Si se pierde la imagen a mitad de camino, lo limpiado queda.
- **Premio y mails:** el código lo genera y lo manda el servidor (`tools/premio.gs`, Google Apps Script con planilla); nunca pasa por la página. La dirección va en `prize.url` de `worlds.json`; vacía = modo demostración, no guarda ni manda nada y lo dice. No juntar mails del público con la marca de un cliente sin su autorización: el formulario y el mail aclaran que es una demostración. La casilla de novedades va sin tildar.
- **El marcador de `auto` no lleva marca:** las hojas viejas impresas con "Boya" siguen abriendo el agua.
- **El cartón real se pliega en 4 y queda en zigzag:** `rastreo.js` ajusta, junto con la homografía, cuánto sobresale cada pliegue (`board.folds` en `worlds.json`). Un rastreo de imagen plana deja de agarrar con 5° de pliegue. Medido con cámara simulada: firme hasta 15° por paño; a 20° falla a ratos. `Tracker.board()` devuelve el plano medio del cartón entero, y el hueco, las hojas y los chorros copian el zigzag.
- **Troquel** (muesca del espejo, 4 manijas, puntas redondeadas): está en `tools/arte.py` y repetido en `HOLES` de `js/parasol.js`; si cambia uno, cambia el otro. Medidas estimadas de una foto: confirmarlas con el fabricante. La segunda hoja de `parasol-imprenta.pdf` lo muestra.
- La animación dobla el cartón por sus pliegues reales (`FOLDS = 2` por lado). El parabrisas refleja y está inclinado; `auto.js` acompaña el ángulo de la mirada para que no se vea solo el techo.
- **Realismo barato para el teléfono:** todo lo caro se calcula en Blender y viaja como imagen. El auto lleva la luz y los brillos horneados tal como se ven de frente (`dia.webp`, `noche.webp`); `js/luz.js` suma solo lo que cambia en el reflejo al moverse, según cuánto brilla cada material (color por vértice). Los objetos se iluminan y reflejan con `entorno-*.webp`, y por las ventanas se ve `calle.webp`. El fuego es una filmación en bucle (`fuego/llama.webp`, 48 cuadros) de una llama simulada. `EXPO` de `tools/texturas.py` y el 0.62 de `film()` en las escenas van de la mano.
- **Blender 4.2 por script, sin MCP:** el conector oficial de Blender pide la 5.1 y no agrega calidad, solo otra forma de mandarle órdenes. Los cielos de `tools/cielo` son de Poly Haven (CC0).
- Unidades: ancho de la imagen de tracking = 1.
- **Ritmo:** tiene que atrapar en los primeros segundos y llegar rápido al remate. Se abre ya medio inundado, el pez salta hacia afuera, pregunta a los 4 s y marca a los 7 s; lo contemplativo va después (`T` en `auto.js`).
- El modelo se baja al activar la cámara, no al encontrar la imagen: hay un solo mundo y así no se espera.
- El auto se mira desde afuera: del espejo se ve la carcasa, nunca el vidrio.

## Parámetros
`?ver` sin cámara (`&c=fuego` o `&c=lavado` para los otros), `&seg=24` congela la historia en ese segundo, `&pliegue=10` muestra el cartón en zigzag, `&hora=22` fuerza la hora, `&fps` muestra los cuadros por segundo.

## Rehacer
1. `python tools/arte.py <trabajo>`: imagen, PDF y carteles. Con `lavado marcador pdf` rehace solo ese cartón.
2. `blender -b --factory-startup -P tools/build.py -- <trabajo> dia noche export entorno`: modelo, luz horneada y reflejos. `preview` y `cosas` dibujan una muestra rápida; `LADO=768 MUESTRAS=16` hornea un borrador. Lo que se mueve está en `tools/cosas.py`.
3. `blender -b --factory-startup -P tools/fuego.py -- <trabajo>`: la llama (varios minutos). Después `python tools/texturas.py <trabajo>` y `python tools/sonidos.py <trabajo>`.
4. Si cambió la imagen: servir en localhost, abrir `tools/compilar.html` y guardar `mundos/parasol.mind`.
5. Subir `updatedAt` en `mundos/worlds.json`, o los teléfonos usan los archivos viejos.
