# Voltio: prompts para generar imágenes (Gemini, gratis)

Dónde: gemini.google.com, con la cuenta normal. Escribir "Crea una imagen:" y pegar el prompt.
- El prompt va en inglés, porque estos modelos responden mejor así.
- Pedir siempre el formato indicado.
- Si sale texto o letras raras en la lata, repetir con "no text, no letters" (el logo lo ponemos nosotros con código).
- Guardar cada imagen en `voltio/assets/` con el nombre indicado.

Idea de marca: **Voltio**, bebida energética colombiana ficticia. Tres sabores:
- **Rayo:** maracuyá, amarillo eléctrico.
- **Trueno:** mora, morado profundo.
- **Brisa:** limón y hierbabuena, verde menta.

## 1. Etiqueta plana para envolver la lata 3D (una por sabor)
Archivo: `etiqueta-rayo.png` (y luego `-trueno` y `-brisa`). Formato: horizontal, 2:1.
```
Flat unwrapped label artwork for an energy drink can, seamless left and right edges so it wraps around a cylinder. Bold abstract design of electric lightning bolts and liquid energy waves, passion fruit seeds and slices integrated into the pattern, colors: electric yellow #FFD400, deep black, small accents of hot orange. Graphic, premium, high contrast, vector-like clean shapes, subtle metallic sheen. No text, no letters, no logos, no can shape, no background outside the artwork, perfectly flat front view, 2:1 aspect ratio.
```
Para los otros sabores, cambiar el fruto y los colores:
- Trueno: `blackberries`, `deep violet #4B1D6E, black, magenta accents`.
- Brisa: `lime slices and mint leaves`, `mint green #3DDC97, black, white accents`.

## 2. Fondos cinematográficos por sabor (sin lata; la lata 3D va encima)
Archivo: `fondo-rayo.jpg`. Formato: 16:9 horizontal.
```
Cinematic wide landscape at night, a dramatic electrical storm over the Andes mountains of Colombia, bright yellow lightning bolts splitting a dark sky, warm yellow glow reflecting on low clouds, empty center area with soft dark space for a product to be placed later, photographic, moody, high dynamic range, 35mm film look. No people, no products, no text. 16:9.
```
- Trueno: `a thunderstorm over a dense dark jungle, violet and magenta lightning, purple mist between the trees`.
- Brisa: `dawn over misty green coffee mountains of Colombia, cool mint-green light, fresh wind moving through the plants`.

## 3. Salpicaduras sobre negro, para superponer (modo "screen")
Archivo: `salpicadura-1.png`. Formato: cuadrado.
```
High-speed photograph of a crown-shaped water splash with flying droplets, isolated on a pure black background, crystal clear water lit from the side with a cool white rim light, extremely sharp, studio product photography. Nothing else in the frame, pure black #000000 background. Square.
```
Variante: `a twisting spiral ribbon of clear water rising upward, droplets around it, pure black background`.

## 4. Foto heroica de referencia (opcional, para comparar contra el 3D)
```
Studio product shot of a matte black aluminum energy drink can standing on a wet black surface, a burst of water splashing around its base, yellow electric light rim on the edges, dramatic low key lighting, centered, pure black background, photorealistic. No text, no logo on the can. 4:5 vertical.
```

## Video (opcional)
La app gratis de Gemini no incluye video (Veo es de pago). Las alternativas con créditos diarios gratis, como Kling o Hailuo, ponen marca de agua y sus límites cambian; hay que revisarlos el día de uso. Si se usan:
- subir la imagen 4 como cuadro inicial;
- pedir un movimiento de 5 segundos: `slow camera orbit around the can, water splash rising in slow motion, black background, no text`.

Con las imágenes 1 a 3 basta para el plan híbrido: lata 3D en WebGL con la etiqueta generada, sobre los fondos y con las salpicaduras animadas al hacer scroll.

## 5. Ingredientes reales para la órbita (fondo blanco, se recortan por código)
Una imagen por sabor, cuadrada. Las piezas deben quedar separadas entre sí, sin tocarse ni tocar el borde, para poder recortarlas una por una.

Archivo: `ingredientes-rayo.jpg`
```
Studio product photography of fresh passion fruit pieces arranged in a loose grid with generous empty space between them: two passion fruit halves cut open showing the yellow pulp and black seeds, one whole yellow passion fruit, three single passion fruit seeds with their glossy yellow pulp sac. Every piece is fully separated from the others, none touching and none touching the edges. Shot from slightly above, soft even light, sharp focus, realistic textures. Isolated on a pure flat white background #FFFFFF, no shadows on the background, no props, no text. Square.
```

Archivo: `ingredientes-trueno.jpg`
```
Studio product photography of fresh Andean blackberries (mora de Castilla) arranged in a loose grid with generous empty space between them: four single ripe dark purple blackberries, two blackberry leaves with serrated edges, one small cluster of three blackberries on a short stem. Every piece is fully separated from the others, none touching and none touching the edges. Soft even light, sharp focus, realistic glossy textures. Isolated on a pure flat white background #FFFFFF, no shadows on the background, no props, no text. Square.
```

Archivo: `ingredientes-brisa.jpg`
```
Studio product photography of fresh lime and spearmint pieces arranged in a loose grid with generous empty space between them: three thin round lime slices seen from the front showing the juicy segments, one lime wedge, three single fresh spearmint leaves, one small spearmint sprig. Every piece is fully separated from the others, none touching and none touching the edges. Soft even light, sharp focus, realistic textures. Isolated on a pure flat white background #FFFFFF, no shadows on the background, no props, no text. Square.
```
Si alguna pieza sale pegada a otra, se puede pedir de nuevo: "same image but with more space between the pieces".
