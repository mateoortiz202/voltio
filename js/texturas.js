// Texturas de Voltio: intenta cargar los archivos de assets/ y, si faltan,
// dibuja un provisional en canvas. Todo determinista (semilla fija).
import { ASSETS } from './datos.js';

// ---------- utilidades ----------
export function azar(semilla) {
  let s = semilla >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const hex2rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mezcla = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

export function cargarImagen(url) {
  if (Array.isArray(url)) return url.reduce((p, u) => p.then(img => img || cargarImagen(u)), Promise.resolve(null));
  return new Promise(res => {
    const img = new Image();
    img.onload = () => res(img.naturalWidth > 0 ? img : null);
    img.onerror = () => res(null);
    img.src = url;
  });
}

// Ruido de valor 2D con interpolación suave (para nubes)
function ruido(seed) {
  const r = azar(seed), P = new Uint8Array(512), V = new Float32Array(256);
  for (let i = 0; i < 256; i++) { P[i] = i; V[i] = r(); }
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [P[i], P[j]] = [P[j], P[i]]; }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const f = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x) & 255, yi = Math.floor(y) & 255, xf = x - Math.floor(x), yf = y - Math.floor(y);
    const a = V[P[P[xi] + yi]], b = V[P[P[xi + 1] + yi]], c = V[P[P[xi] + yi + 1]], d = V[P[P[xi + 1] + yi + 1]];
    const u = f(xf), v = f(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

// Silueta de rayo (normalizada 0..1)
const RAYO = [[0.58, 0], [0.12, 0.56], [0.44, 0.56], [0.3, 1], [0.88, 0.38], [0.56, 0.38], [0.78, 0]];
function rayo(g, x, y, w, h, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.beginPath();
  RAYO.forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo']((px - 0.5) * w, (py - 0.5) * h));
  g.closePath(); g.restore();
}

// ---------- ETIQUETA ----------
// Proporción real del cuerpo de la lata: circunferencia / alto de la etiqueta
export const CUERPO = { radio: 0.28, alto: 1.1 };
export const ASPECTO_ETIQ = (2 * Math.PI * CUERPO.radio) / CUERPO.alto; // ~1,6: la textura se hace con esta proporción y no se deforma
const K_ETIQ = 1;

function patronEtiqueta(g, W, H, s) {
  const r = azar(s.id.length * 977 + 13);
  g.fillStyle = s.base; g.fillRect(0, 0, W, H);
  // ondas de energía
  g.lineWidth = H * 0.012; g.strokeStyle = s.secundario; g.globalAlpha = 0.55;
  for (let k = 0; k < 6; k++) {
    const y0 = H * (0.1 + k * 0.16), amp = H * 0.035, fase = r() * 6.28;
    g.beginPath();
    for (let x = 0; x <= W; x += 8) { const y = y0 + Math.sin(x / W * 6.283 * 3 + fase) * amp; x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
  g.globalAlpha = 1;
  // rayos grandes, repetidos a los lados para que la costura no se note
  const oscuro = s.id === 'trueno' ? '#0d0612' : '#12100b';
  for (let k = 0; k < 9; k++) {
    const x = r() * W, y = H * (0.15 + r() * 0.7), w = H * (0.22 + r() * 0.3), rot = -0.5 + r() * 1.0;
    const c = k % 3 === 2 ? s.secundario : oscuro;
    for (const dx of [-W, 0, W]) { rayo(g, x + dx, y, w * K_ETIQ * 0.55, w, rot); g.fillStyle = c; g.fill(); }
  }
  // motivo del fruto: círculos con semillas
  for (let k = 0; k < 14; k++) {
    const x = r() * W, y = r() * H, rr = H * (0.02 + r() * 0.035);
    for (const dx of [-W, 0, W]) {
      g.beginPath(); g.ellipse(x + dx, y, rr * K_ETIQ, rr, 0, 0, 7); g.fillStyle = oscuro; g.fill();
      g.beginPath(); g.ellipse(x + dx, y, rr * K_ETIQ * 0.45, rr * 0.45, 0, 0, 7); g.fillStyle = s.secundario; g.fill();
    }
  }
}

// Logo y textos (siempre por código, también sobre la etiqueta generada).
// El frente (u = 0,5) queda libre para la ilustración; la marca va en dos bandas.
function textosEtiqueta(g, W, H, s) {
  const bandaA = H * 0.17, bandaB = H * 0.1;
  g.fillStyle = s.franja; g.fillRect(0, 0, W, bandaA); g.fillRect(0, H - bandaB, W, bandaB);
  g.fillStyle = s.letraFranja; g.fillRect(0, bandaA, W, H * 0.008); g.fillRect(0, H - bandaB - H * 0.008, W, H * 0.008);
  // VOLTIO al frente y repetido atrás, para que se lea al girar
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [u, tam] of [[0.5, 0.15], [0.0, 0.11], [1.0, 0.11]]) {
    g.save(); g.translate(W * u, bandaA * 0.54);
    g.font = `900 ${H * tam}px "Big Shoulders Display", Impact, sans-serif`;
    if ('letterSpacing' in g) g.letterSpacing = `${H * 0.012}px`;
    g.fillStyle = s.letraFranja; g.fillText('VOLTIO', 0, 0); g.restore();
  }
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  // rayitos a los lados del nombre
  for (const dx of [-1, 1]) { rayo(g, W * 0.5 + dx * H * 0.36, bandaA * 0.52, H * 0.05, H * 0.1, 0); g.fillStyle = s.letraFranja; g.fill(); }
  // banda de abajo: sabor, contenido y cafeína
  g.font = `800 ${H * 0.06}px "Big Shoulders Display", sans-serif`; g.fillStyle = s.letraFranja;
  g.fillText(`${s.nombre.toUpperCase()} · ${s.fruta.toUpperCase()}`, W * 0.5, H - bandaB * 0.5);
  g.font = `600 ${H * 0.036}px "Archivo", sans-serif`;
  g.fillText('250 ml', W * 0.27, H - bandaB * 0.5); g.fillText('80 mg de cafeína', W * 0.73, H - bandaB * 0.5);
  // atrás (cerca de la costura): aviso
  g.textAlign = 'left'; g.font = `600 ${H * 0.026}px "Archivo", sans-serif`;
  const aviso = ['Bebida energética. Marca ficticia.', 'No recomendada para menores,', 'embarazadas ni personas', 'sensibles a la cafeína.', 'No mezclar con alcohol.'];
  const anchoAviso = Math.max(...aviso.map(l => g.measureText(l).width));
  g.fillStyle = s.franja; g.fillRect(W * 0.03, H * 0.585, anchoAviso + H * 0.04, H * 0.25);
  g.fillStyle = s.letraFranja;
  aviso.forEach((l, i) => g.fillText(l, W * 0.03 + H * 0.02, H * (0.63 + i * 0.044)));
}

// Ilustración real: se recorta al centro a la proporción del cuerpo (para que
// las frutas no salgan ovaladas) y se funde un borde con el otro, así la costura
// trasera no se nota aunque la imagen no empate.
function ilustracionEnvolvente(g, img, W, H) {
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const cw = Math.min(iw, ih * ASPECTO_ETIQ), ch = cw / ASPECTO_ETIQ, cx = (iw - cw) / 2, cy = (ih - ch) / 2;
  const f = 0.06; // ancho del fundido (fracción)
  // la imagen se pinta "corrida" f a la izquierda y los primeros f se rellenan con el final, fundidos
  const fuente = lienzo(W, H), fg = fuente.getContext('2d');
  fg.drawImage(img, cx, cy, cw, ch, 0, 0, W * (1 + f), H);
  g.drawImage(fuente, 0, 0);
  const tira = lienzo(Math.ceil(W * f), H), tg = tira.getContext('2d');
  // lo que hay justo después del borde derecho (x = W .. W(1+f)) continúa en x = 0
  tg.drawImage(img, cx + cw / (1 + f), cy, cw * f / (1 + f), ch, 0, 0, tira.width, H);
  const gr = tg.createLinearGradient(0, 0, tira.width, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  tg.globalCompositeOperation = 'destination-in'; tg.fillStyle = gr; tg.fillRect(0, 0, tira.width, H);
  g.drawImage(tira, 0, 0);
}

export async function etiquetaCanvas(s, W) {
  const H = Math.round(W / ASPECTO_ETIQ), c = lienzo(W, H), g = c.getContext('2d');
  const img = await cargarImagen(ASSETS.etiqueta(s.id));
  if (img) ilustracionEnvolvente(g, img, W, H); else patronEtiqueta(g, W, H, s);
  textosEtiqueta(g, W, H, s);
  c.dataset.origen = img ? 'archivo' : 'provisional';
  return c;
}

// ---------- FONDO (mundo del sabor) ----------
export async function fondoCanvas(s, W, H) {
  const img = await cargarImagen(ASSETS.fondo(s.id));
  if (img) { img.dataset.origen = 'archivo'; return img; }
  return fondoProvisional(s, W, H);
}

function cresta(g, W, H, base, amp, seed, color, filo) {
  const n = ruido(seed); g.beginPath(); g.moveTo(0, H);
  const pts = [];
  for (let x = 0; x <= W; x += 6) {
    const t = x / W;
    const y = base - amp * (0.55 * n(t * 3, seed) + 0.3 * n(t * 9, seed + 3) + 0.15 * n(t * 27, seed + 7)) - amp * 0.4 * Math.abs(Math.sin(t * 2.2 + seed));
    pts.push([x, y]); g.lineTo(x, y);
  }
  g.lineTo(W, H); g.closePath(); g.fillStyle = color; g.fill();
  if (filo) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = filo; g.lineWidth = 1.5; g.stroke(); }
}

function trueno(g, x0, y0, x1, y1, r, color, ancho, ramas = 3) {
  const pts = [[x0, y0], [x1, y1]];
  for (let it = 0; it < 6; it++) {
    for (let i = pts.length - 1; i > 0; i--) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay);
      pts.splice(i, 0, [(ax + bx) / 2 + (r() - 0.5) * l * 0.45, (ay + by) / 2 + (r() - 0.5) * l * 0.12]);
    }
  }
  const linea = (w, c, a) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineWidth = w; g.strokeStyle = c; g.globalAlpha = a; g.stroke(); };
  g.lineJoin = 'round'; g.lineCap = 'round';
  linea(ancho * 9, color, 0.08); linea(ancho * 4, color, 0.25); linea(ancho * 1.6, color, 0.8); linea(ancho * 0.6, '#fffaf0', 1);
  g.globalAlpha = 1;
  for (let k = 0; k < ramas; k++) {
    const p = pts[(pts.length * (0.25 + r() * 0.5)) | 0];
    trueno(g, p[0], p[1], p[0] + (r() - 0.5) * (y1 - y0) * 0.8, p[1] + (y1 - y0) * (0.2 + r() * 0.3), r, color, ancho * 0.5, 0);
  }
}

export function fondoProvisional(s, W, H) {
  const c = lienzo(W, H), g = c.getContext('2d'), r = azar(s.id.charCodeAt(0) * 31 + 7);
  const [c0, c1, c2] = s.cielo.map(hex2rgb), luz = hex2rgb(s.base);
  // nubes con ruido (en baja y luego ampliadas)
  const w = Math.ceil(W / 4), h = Math.ceil(H / 4), pc = lienzo(w, h), pg = pc.getContext('2d'), id = pg.createImageData(w, h);
  const n = ruido(s.id.length * 101), gx = 0.62, gy = s.id === 'brisa' ? 0.62 : 0.28;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h; let f = 0, a = 0.5, fr = 3;
    for (let o = 0; o < 5; o++) { f += a * n(u * fr * (W / H) + o * 17, v * fr * 1.6); a *= 0.5; fr *= 2.1; }
    const d = Math.hypot((u - gx) * (W / H), v - gy);
    const brillo = Math.max(0, 1 - d * 1.5);
    let col = mezcla(c0, c1, Math.min(1, f * 1.4));
    col = mezcla(col, c2, Math.pow(f, 2.2) * (0.6 + brillo * 1.6));
    col = mezcla(col, luz, Math.pow(brillo, 3) * f * 0.55);
    if (s.id === 'brisa') col = mezcla(col, [190, 235, 210], Math.pow(Math.max(0, v - 0.35), 1.5) * 0.35);
    const i = (y * w + x) * 4; id.data[i] = col[0]; id.data[i + 1] = col[1]; id.data[i + 2] = col[2]; id.data[i + 3] = 255;
  }
  pg.putImageData(id, 0, 0);
  g.imageSmoothingQuality = 'high'; g.drawImage(pc, 0, 0, W, H);
  // relámpagos
  if (s.id !== 'brisa') {
    const col = s.id === 'trueno' ? '#d77bff' : '#ffe14d';
    trueno(g, W * gx, 0, W * (gx + 0.05), H * 0.62, r, col, Math.max(1.5, W / 640));
    trueno(g, W * 0.18, H * 0.05, W * 0.12, H * 0.5, r, col, Math.max(1, W / 900), 2);
    if (s.id === 'trueno') trueno(g, W * 0.86, H * 0.02, W * 0.92, H * 0.45, r, '#ff5fb6', Math.max(1, W / 900), 2);
  }
  // paisaje
  if (s.id === 'rayo') {
    cresta(g, W, H, H * 0.74, H * 0.3, 3, '#1a1508', 'rgba(255,212,0,.35)');
    cresta(g, W, H, H * 0.84, H * 0.22, 11, '#0f0c06', 'rgba(255,212,0,.18)');
    cresta(g, W, H, H * 0.95, H * 0.16, 19, '#070604');
  } else if (s.id === 'trueno') {
    for (let capa = 0; capa < 3; capa++) {
      const base = H * (0.78 + capa * 0.08), col = ['#1d0d29', '#12081a', '#08040b'][capa];
      g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
      for (let x = -40; x < W + 80; x += 30 + r() * 50) {
        const rr = 30 + r() * 70 * (1 + capa * 0.4); g.moveTo(x + rr, base); g.arc(x, base - rr * 0.3, rr, 0, Math.PI * 2);
      }
      g.fill(); g.fillRect(0, base, W, H - base);
      const bruma = g.createLinearGradient(0, base - H * 0.12, 0, base + H * 0.05);
      bruma.addColorStop(0, 'rgba(120,50,170,0)'); bruma.addColorStop(0.6, 'rgba(120,50,170,.22)'); bruma.addColorStop(1, 'rgba(120,50,170,0)');
      g.fillStyle = bruma; g.fillRect(0, base - H * 0.12, W, H * 0.17);
    }
  } else {
    const capas = ['#2f6e57', '#1e4d3d', '#123428', '#08180f'];
    capas.forEach((col, i) => {
      cresta(g, W, H, H * (0.66 + i * 0.09), H * (0.12 + i * 0.03), 5 + i * 7, col);
      const bruma = g.createLinearGradient(0, H * (0.6 + i * 0.09), 0, H * (0.72 + i * 0.09));
      bruma.addColorStop(0, 'rgba(210,245,228,0)'); bruma.addColorStop(1, 'rgba(210,245,228,.16)');
      g.fillStyle = bruma; g.fillRect(0, H * (0.6 + i * 0.09), W, H * 0.12);
    });
    // surcos de café en la loma de adelante
    g.strokeStyle = 'rgba(61,220,151,.22)'; g.lineWidth = 2;
    for (let k = 0; k < 9; k++) { g.beginPath(); for (let x = 0; x <= W; x += 10) { const y = H * (0.9 + k * 0.014) - Math.sin(x / W * 3 + k * 0.3) * H * 0.03; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  }
  // centro más oscuro para que la lata respire
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.1, W / 2, H / 2, H * 0.9);
  v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  c.dataset.origen = 'provisional';
  return c;
}

// ---------- SALPICADURA ----------
export async function salpicaduraCanvas() {
  const img = await cargarImagen(ASSETS.salpicadura);
  if (img) { const c = lienzo(img.naturalWidth, img.naturalHeight); c.getContext('2d').drawImage(img, 0, 0); c.dataset.origen = 'archivo'; return c; }
  const S = 512, c = lienzo(S, S), g = c.getContext('2d'), r = azar(42);
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  const cx = S / 2, cy = S * 0.68;
  g.lineCap = 'round';
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * Math.PI * 2, ex = Math.cos(a) * S * 0.3, ey = Math.sin(a) * S * 0.07;
    const alto = S * (0.12 + r() * 0.22) * (0.6 + 0.4 * Math.abs(Math.cos(a)));
    const x0 = cx + ex, y0 = cy + ey, x1 = cx + ex * 1.25, y1 = y0 - alto;
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(220,240,255,.15)'); gr.addColorStop(1, 'rgba(240,250,255,.9)');
    g.strokeStyle = gr; g.lineWidth = 3 + r() * 6;
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx + ex * 1.1, y0 - alto * 0.5, x1, y1); g.stroke();
    g.beginPath(); g.arc(x1 + (r() - 0.5) * 10, y1 - 8 - r() * 30, 3 + r() * 6, 0, 7); g.fillStyle = 'rgba(245,252,255,.95)'; g.fill();
  }
  g.beginPath(); g.ellipse(cx, cy, S * 0.3, S * 0.07, 0, 0, 7); g.lineWidth = 7; g.strokeStyle = 'rgba(230,245,255,.75)'; g.stroke();
  for (let k = 0; k < 60; k++) { const a = r() * 6.28, d = S * (0.1 + r() * 0.38); g.beginPath(); g.arc(cx + Math.cos(a) * d, cy - Math.abs(Math.sin(a)) * d * 1.1, 1 + r() * 4, 0, 7); g.fillStyle = `rgba(235,248,255,${0.4 + r() * 0.6})`; g.fill(); }
  c.dataset.origen = 'provisional';
  return c;
}

// ---------- LATA EN 2D (respaldo sin WebGL) ----------
// Dibuja la lata de frente con la etiqueta envuelta (columna por columna).
export function lata2D(etiqueta, s, alto = 900) {
  const ancho = Math.round(alto * 0.4), c = lienzo(ancho, alto), g = c.getContext('2d');
  const R = ancho * 0.49, cx = ancho / 2, yTop = alto * 0.09, yCuerpo0 = alto * 0.135, yCuerpo1 = alto * 0.905, yBot = alto * 0.97;
  const metal = g.createLinearGradient(cx - R, 0, cx + R, 0);
  [[0, '#55585e'], [0.18, '#e9ebef'], [0.35, '#9a9ea6'], [0.62, '#d4d7dc'], [0.85, '#6c7078'], [1, '#3a3d42']].forEach(([o, col]) => metal.addColorStop(o, col));
  // cuello y fondo
  g.fillStyle = metal;
  g.beginPath(); g.moveTo(cx - R, yCuerpo0 + 2); g.bezierCurveTo(cx - R, yCuerpo0 - alto * 0.02, cx - R * 0.86, yTop + alto * 0.012, cx - R * 0.84, yTop); g.lineTo(cx + R * 0.84, yTop); g.bezierCurveTo(cx + R * 0.86, yTop + alto * 0.012, cx + R, yCuerpo0 - alto * 0.02, cx + R, yCuerpo0 + 2); g.fill();
  g.beginPath(); g.moveTo(cx - R, yCuerpo1 - 2); g.bezierCurveTo(cx - R, yCuerpo1 + alto * 0.03, cx - R * 0.86, yBot - alto * 0.01, cx - R * 0.78, yBot); g.lineTo(cx + R * 0.78, yBot); g.bezierCurveTo(cx + R * 0.86, yBot - alto * 0.01, cx + R, yCuerpo1 + alto * 0.03, cx + R, yCuerpo1 - 2); g.fill();
  // tapa (elipse) y anillo
  g.beginPath(); g.ellipse(cx, yTop, R * 0.84, R * 0.12, 0, 0, 7); g.fillStyle = '#c9ccd2'; g.fill();
  g.beginPath(); g.ellipse(cx, yTop + 1, R * 0.74, R * 0.09, 0, 0, 7); g.fillStyle = '#9ea2a9'; g.fill();
  g.beginPath(); g.ellipse(cx + R * 0.05, yTop, R * 0.22, R * 0.05, 0, 0, 7); g.fillStyle = '#e4e6ea'; g.fill();
  // cuerpo con la etiqueta envuelta
  const eW = etiqueta.width, eH = etiqueta.height, hC = yCuerpo1 - yCuerpo0;
  for (let x = 0; x < 2 * R; x++) {
    const xn = (x + 0.5) / R - 1, u = 0.5 + Math.asin(xn) / (2 * Math.PI);
    g.drawImage(etiqueta, Math.min(eW - 1, u * eW), 0, 1, eH, cx - R + x, yCuerpo0, 1, hC);
  }
  // sombreado cilíndrico y brillo
  const sh = g.createLinearGradient(cx - R, 0, cx + R, 0);
  [[0, 'rgba(0,0,0,.6)'], [0.2, 'rgba(255,255,255,.18)'], [0.3, 'rgba(255,255,255,.04)'], [0.7, 'rgba(0,0,0,.08)'], [1, 'rgba(0,0,0,.65)']].forEach(([o, col]) => sh.addColorStop(o, col));
  g.fillStyle = sh; g.fillRect(cx - R, yCuerpo0, 2 * R, hC);
  return c;
}
