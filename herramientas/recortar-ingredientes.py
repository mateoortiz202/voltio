"""Recorta las fotos de ingredientes (fondo blanco) en piezas con transparencia limpia.

Uso: python herramientas/recortar-ingredientes.py trueno brisa
Lee assets/ingredientes-<sabor>.jpg y escribe assets/piezas/<sabor>-N.webp y assets/piezas/<sabor>.json.

Pasos:
1. Fondo = color del borde. Se quitan el blanco del borde, las sombras claras pegadas a él
   y también los huecos blancos encerrados (entre tallos u hojas) si no son simples brillos.
2. Borde suave por "matting": en la franja del contorno se calcula cuánto de cada píxel es
   fondo y se le pone el color del interior más cercano, así no queda halo gris ni blanco.
3. Cada pieza conectada se guarda por separado.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

RAIZ = Path(__file__).resolve().parent.parent
MIN_HUECO = 30      # px: huecos blancos encerrados más chicos se tratan como brillo y se conservan
FRANJA = 3          # px de borde donde se recalcula el alfa


def recortar(sabor, depurar=None):
    a = np.asarray(Image.open(RAIZ / f"assets/ingredientes-{sabor}.jpg").convert("RGB")).astype(np.float32)
    H, W, _ = a.shape
    borde = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    fondo_col = np.median(borde, 0)
    sat = a.max(-1) - a.min(-1)
    lum = a.mean(-1)
    lum_fondo = fondo_col.mean()

    puro = (sat <= 12) & (lum >= lum_fondo - 22)            # blanco del fondo
    sombra = (sat <= 24) & (lum >= 135)                      # blanco + sombras grises claras

    # sombras/blanco conectados con el borde
    lab, n = nd.label(sombra)
    toca = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    fondo = np.isin(lab, toca[toca > 0])
    # huecos blancos encerrados (entre tallos, hojas, racimos)
    lab2, n2 = nd.label(puro & ~fondo)
    if n2:
        tam = nd.sum(np.ones_like(lab2), lab2, index=np.arange(1, n2 + 1))
        grandes = np.where(tam >= MIN_HUECO)[0] + 1
        huecos = np.isin(lab2, grandes)
        # el hueco se agranda a su sombra gris pegada
        huecos = nd.binary_propagation(huecos, mask=sombra & ~fondo)
        fondo |= huecos
    # Limpieza fuerte solo en piezas oscuras (moras, hojas): ahí las sombras y los blancos
    # sobrantes son zonas LISAS y casi sin color, y la pieza tiene textura (granos, venas).
    # En piezas claras (limón) no se toca: su parte blanca se parece a una sombra.
    m1 = nd.uniform_filter(lum, 7); m2 = nd.uniform_filter(lum * lum, 7)
    liso = np.sqrt(np.maximum(m2 - m1 * m1, 0)) < 7
    candidata = liso & (((sat <= 22) & (lum >= 80)) | ((sat <= 45) & (lum >= 140)))
    labp, npz = nd.label(~fondo, structure=np.ones((3, 3)))
    oscuras = np.zeros_like(fondo); verdes = np.zeros_like(fondo)
    for k, sl in enumerate(nd.find_objects(labp), 1):
        pieza = labp[sl] == k
        if pieza.sum() > 200 and lum[sl][pieza].mean() < 150:
            y0, y1 = max(0, sl[0].start - 12), min(H, sl[0].stop + 12)
            x0, x1 = max(0, sl[1].start - 12), min(W, sl[1].stop + 12)
            oscuras[y0:y1, x0:x1] = True
            if sat[sl][pieza].mean() > 45: verdes[y0:y1, x0:x1] = True
    cand = candidata & oscuras
    fondo = nd.binary_propagation(fondo, mask=fondo | cand)      # sombras pegadas al fondo
    liso10 = np.sqrt(np.maximum(m2 - m1 * m1, 0)) < 10
    encerr = oscuras & liso10 & (sat <= 22) & (lum >= 80)
    lab5, n5 = nd.label(cand & ~fondo)                            # sombras y blancos encerrados
    if n5:
        tam = nd.sum(np.ones_like(lab5), lab5, index=np.arange(1, n5 + 1))
        fondo |= np.isin(lab5, np.where(tam >= 120)[0] + 1)
    # sombras grises algo más oscuras, solo si están ENCERRADAS (no tocan el fondo): así no muerde bordes
    lab6, n6 = nd.label(encerr & ~fondo)
    if n6:
        tam = nd.sum(np.ones_like(lab6), lab6, index=np.arange(1, n6 + 1))
        tocan = np.unique(lab6[nd.binary_dilation(fondo) & (lab6 > 0)])
        ok = [k for k in np.where(tam >= 120)[0] + 1 if k not in set(tocan.tolist())]
        fondo |= np.isin(lab6, ok)
    # Pelado del contorno en piezas oscuras: capa por capa, se quita el borde que sea mucho
    # más claro que el interior cercano (halos de sombra clara, blanco atrapado en uniones).
    q1 = nd.uniform_filter(lum, 3); q2 = nd.uniform_filter(lum * lum, 3)
    liso3 = np.sqrt(np.maximum(q2 - q1 * q1, 0)) < 9
    for _ in range(10):
        fr = ~fondo
        d = nd.distance_transform_edt(fr)
        _, (ry, rx) = nd.distance_transform_edt(~(d > 7), return_indices=True)
        ref = lum[ry, rx]
        borde_px = fr & nd.binary_dilation(fondo) & oscuras
        quitar = borde_px & (lum - ref > 38) & (sat < 60) & (liso3 | (verdes & (lum >= 120)))
        if not quitar.any(): break
        fondo |= quitar
    frente = ~fondo
    # pasada final cerca del contorno (12 px): fuera lo pálido sin textura en hojas,
    # y lo gris liso en moras; grupos chicos se ignoran para no comer brillos
    dfin = nd.distance_transform_edt(frente)
    cerca = frente & (dfin < 12)
    resto = cerca & ((verdes & (lum > 140) & (sat < 50)) | (oscuras & ~verdes & (sat < 20) & (lum > 75) & liso10))
    lab7, n7 = nd.label(resto)
    if n7:
        tam = nd.sum(np.ones_like(lab7), lab7, index=np.arange(1, n7 + 1))
        fuera = np.isin(lab7, np.where(tam >= 25)[0] + 1)
        # solo grupos que tocan el fondo o están rodeados de más fondo (no brillos internos)
        toca7 = np.unique(lab7[nd.binary_dilation(fondo, iterations=2) & (lab7 > 0)])
        frente &= ~(fuera & np.isin(lab7, toca7))
    frente = nd.binary_opening(frente, iterations=1)         # quita pelusa de 1 px

    # distancia al fondo e interior confiable
    dist = nd.distance_transform_edt(frente)
    interior = dist > FRANJA
    _, (iy, ix) = nd.distance_transform_edt(~interior, return_indices=True)
    col_int = a[iy, ix]                                       # color del interior más cercano
    lejos = np.hypot(iy - np.arange(H)[:, None], ix - np.arange(W)[None, :]) > FRANJA + 3  # piezas muy delgadas (tallos)

    # alfa por matting en la franja: p = alfa*f + (1-alfa)*fondo
    f_b = col_int - fondo_col
    p_b = a - fondo_col
    den = (f_b ** 2).sum(-1)
    alfa_m = np.clip((p_b * f_b).sum(-1) / np.maximum(den, 1), 0, 1)
    # en tallos finos el color interior no sirve: alfa por distancia al color de fondo
    alfa_d = np.clip(np.abs(p_b).max(-1) / 60, 0, 1)
    alfa = np.where(lejos, alfa_d, alfa_m)
    alfa = np.where(interior, 1.0, np.where(frente, alfa, 0.0))
    alfa = np.where(frente & (dist <= 1.0), alfa * 0.9, alfa)  # el último píxel un poco más suave
    color = np.where((frente & ~interior & ~lejos)[..., None], col_int, a)
    # en tallos: quitar el blanco mezclado (descontaminar)
    dec = (a - (1 - alfa[..., None]) * fondo_col) / np.maximum(alfa[..., None], 0.05)
    color = np.where((frente & lejos & ~interior)[..., None], np.clip(dec, 0, 255), color)

    rgba = np.dstack([np.clip(color, 0, 255), alfa * 255]).astype(np.uint8)

    # piezas
    lab3, n3 = nd.label(alfa > 0.02, structure=np.ones((3, 3)))
    sal = RAIZ / "assets/piezas"; sal.mkdir(exist_ok=True)
    for viejo in sal.glob(f"{sabor}-*.webp"): viejo.unlink()
    piezas = []
    for k, sl in enumerate(nd.find_objects(lab3), 1):
        area = int((lab3[sl] == k).sum())
        if area < H * W * 0.004: continue
        y0, y1 = max(0, sl[0].start - 4), min(H, sl[0].stop + 4)
        x0, x1 = max(0, sl[1].start - 4), min(W, sl[1].stop + 4)
        trozo = rgba[y0:y1, x0:x1].copy()
        trozo[..., 3] = np.where(lab3[y0:y1, x0:x1] == k, trozo[..., 3], 0)
        piezas.append((area, trozo))
    piezas.sort(key=lambda p: -p[0])
    manifiesto = []
    for i, (area, trozo) in enumerate(piezas):
        nombre = f"{sabor}-{i + 1}.webp"
        Image.fromarray(trozo, "RGBA").save(sal / nombre, quality=92, method=6)
        manifiesto.append({"archivo": f"assets/piezas/{nombre}", "area": area, "ancho": trozo.shape[1], "alto": trozo.shape[0]})
    (sal / f"{sabor}.json").write_text(json.dumps(manifiesto, indent=1), encoding="utf-8")
    if depurar:
        d = a.copy(); d[fondo & ~np.isin(lab, toca[toca > 0])] = [255, 0, 0]
        Image.fromarray(d.astype(np.uint8)).save(Path(depurar) / f"huecos-{sabor}.jpg", quality=85)
    print(sabor, len(manifiesto), "piezas", [m["area"] for m in manifiesto])


if __name__ == "__main__":
    args = [x for x in sys.argv[1:] if not x.startswith("--")]
    dep = next((x.split("=", 1)[1] for x in sys.argv[1:] if x.startswith("--depurar=")), None)
    for s in args or ["trueno", "brisa"]: recortar(s, dep)
