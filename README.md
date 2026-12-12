# Voltio

Página de producto para una bebida energética colombiana **ficticia**, hecha como pieza de portafolio. Tres sabores: Rayo (maracuyá), Trueno (mora) y Brisa (limón con hierbabuena).

**Verla en vivo:** https://mateoortiz202.github.io/voltio/

## Qué tiene

- **Lata en 3D** (Three.js) modelada por código: cuerpo, cuello, anillo, tapa, pestaña y fondo, con reflejos de metal. Sigue el mouse y se gira arrastrándola; en celular se desliza de lado.
- **Intro:** un rayo dibuja el contorno de la lata, la lata se carga como una batería y el nombre se enciende letra por letra.
- **Sabores como pilas:** al elegir uno, un destello recorre la lata y cambia la etiqueta, el paisaje se abre en círculo desde la lata y toda la página toma el color del sabor.
- **Ingredientes alrededor de la lata:** moras, hojas, rodajas de limón y hierbabuena son fotos recortadas pieza por pieza; el maracuyá y las gotas de agua están hechos en 3D.
- **Qué tiene una lata:** un voltímetro que avanza con el scroll y va encendiendo cada dato, mientras el texto grande se abre alrededor de la lata.
- **Pie:** al pasar el mouse por VOLTIO saltan chispas entre las letras.
- Versión sin 3D para equipos sin WebGL y respeto por la opción de reducir movimiento.

## Cómo verla en local

```
python -m http.server 8796 --bind 127.0.0.1
```
y abrir http://127.0.0.1:8796/ (con `file://` no funciona, el 3D necesita http).

Parámetros útiles: `?intro=0` (sin intro), `?sabor=0|1|2`, `?vel=0.25` (intro en cámara lenta), `?sin3d`.

## Archivos

| Archivo | Qué hace |
| --- | --- |
| `index.html`, `estilos.css` | estructura y estilos |
| `js/app.js` | scroll, posición de la lata por secciones, intro, sabores, medidor, texto que se abre |
| `js/lata3d.js` | modelo de la lata, efecto de carga, cambio de etiqueta y órbita de ingredientes |
| `js/ingredientes3d.js` | ingredientes 3D y carga de las piezas recortadas |
| `js/texturas.js` | etiqueta, fondos y la lata en 2D para equipos sin WebGL |
| `js/datos.js` | sabores, colores y lecturas del medidor |
| `herramientas/recortar-ingredientes.py` | recorta las fotos de ingredientes (fondo blanco) en piezas con transparencia limpia |

Sin CDN: Three.js (r160, licencia MIT) y las fuentes Big Shoulders Display y Archivo (Google Fonts, licencia OFL) van en `vendor/`.

## Créditos y aviso

- Marca, sabores, tiendas, precios y tabla nutricional son **inventados** para la demostración.
- Las etiquetas, los paisajes y las fotos de ingredientes se generaron con IA (Gemini) para esta demo; todo lo demás (lata, animaciones, recortes, ingredientes 3D) está hecho por código.
- Hecha en Medellín.
