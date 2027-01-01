# Parasol

Parasol de parabrisas con realidad aumentada, sin app: el cartón se pliega y el auto se llena de agua, se prende fuego, o hay que limpiarle el vidrio con el dedo para ganar un premio, según cuál de los tres se escanee. **Demostraciones: agua y fuego son una propuesta no oficial para Sancor Seguros; la raspadita es para un lavadero, con nombre de muestra.**

- Sitio y destino del QR: https://nicolas-wall.github.io/parasol/ (aseguradora) y https://nicolas-wall.github.io/parasol/?c=lavado (lavadero)
- Sin cámara: https://nicolas-wall.github.io/parasol/?ver (agua) y https://nicolas-wall.github.io/parasol/?ver&c=fuego
- Agua, muestra A4: `mundos/parasol-a4.pdf`, o en blanco y negro `mundos/parasol-a4-byn.pdf`. Imprenta (130 x 60 cm, sin demasía): `mundos/parasol-imprenta.pdf`
- Fuego y raspadita: los mismos tres archivos, con `parasol-fuego` o `parasol-lavado` en el nombre. Raspadita sin cámara: https://nicolas-wall.github.io/parasol/?ver&c=lavado
- El premio de la raspadita pide un mail. Para que guarde los mails y mande los códigos de verdad, seguir los pasos de `tools/premio.gs`; mientras tanto funciona como demostración y no guarda nada.

Usa MindAR y Three.js. Nació en el proyecto MiniWorlds, del que toma el seguimiento de imagen (`js/`).

Cielos usados para iluminar el auto: `gum_trees` y `dikhololo_night`, de [Poly Haven](https://polyhaven.com) (CC0).
