// Voltio: orquesta la lata (3D o 2D), el scroll, los sabores, el medidor y las chispas.
import { SABORES, LECTURAS } from './datos.js';
import { etiquetaCanvas, fondoCanvas, salpicaduraCanvas, lata2D } from './texturas.js';

const P = new URLSearchParams(location.search);
const VEL = Math.max(0.05, +P.get('vel') || 1);
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sinIntro = reducido || P.get('intro') === '0';
let movil = innerWidth <= 760;
const tactil = matchMedia('(pointer: coarse)').matches;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = t => t * t * (3 - 2 * t);
const amort = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// ---------- fuentes primero (la etiqueta se dibuja con ellas) ----------
await Promise.race([
  Promise.all([document.fonts.load('900 40px "Big Shoulders Display"'), document.fonts.load('700 20px "Archivo"')]),
  new Promise(r => setTimeout(r, 2500)),
]);

// ---------- letras partidas en spans ----------
function partir(el, porPalabra = false) {
  const txt = el.textContent.trim(); el.textContent = '';
  const out = [];
  if (porPalabra) {
    txt.split(/\s+/).forEach((pal, i, arr) => {
      const p = document.createElement('span'); p.className = 'p';
      [...pal].forEach(ch => { const l = document.createElement('span'); l.className = 'l'; l.textContent = ch; p.append(l); out.push(l); });
      el.append(p); if (i < arr.length - 1) el.append(' ');
    });
  } else [...txt].forEach(ch => { const l = document.createElement('span'); l.className = 'l'; l.textContent = ch; el.append(l); out.push(l); });
  return out;
}
const letrasInicio = partir($('.inicio .gigante span'));
letrasInicio.forEach((l, i) => l.style.transitionDelay = `${i * 70}ms`);
const letrasPie = partir($('.pie-gigante span'));
const letrasAbierto = partir($('#textoAbierto'), true);

// Ajustar las palabras gigantes al ancho de la pantalla
function ajustarGigantes() {
  $$('.gigante').forEach(g => {
    g.style.fontSize = '100px';
    const w = g.firstElementChild.getBoundingClientRect().width;
    g.style.fontSize = `${100 * (document.documentElement.clientWidth * 0.97) / w}px`;
    g.classList.add('ajustada');
  });
}

// ---------- pilas (stickers de sabor) ----------
const pilasEl = $('.pilas');
SABORES.forEach((s, i) => {
  const b = document.createElement('button');
  b.className = 'pila'; b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i === 0 ? 'true' : 'false');
  b.setAttribute('aria-label', `${s.nombre}, ${s.fruta}`); b.style.setProperty('--giro', ['-5deg', '3deg', '-2deg'][i]);
  const tinta = s.botonTinta;
  b.innerHTML = `<svg viewBox="0 0 140 64" aria-hidden="true">
    <rect x="3" y="3" width="124" height="58" rx="12" fill="#F2EDE4"/>
    <rect x="122" y="20" width="16" height="24" rx="5" fill="#F2EDE4"/>
    <rect x="9" y="9" width="112" height="46" rx="8" fill="${s.botonFondo}"/>
    <rect x="121" y="25" width="10" height="14" rx="3" fill="${s.botonFondo}"/>
    <path d="M24 13 15 33h7l-3 18 11-22h-7l4-16z" fill="${tinta}"/>
    <text x="40" y="40" font-family="Big Shoulders Display, Impact, sans-serif" font-weight="800" font-size="25" letter-spacing="1.5" fill="${tinta}">${s.nombre.toUpperCase()}</text>
    <rect class="barra" x="104" y="16" width="10" height="9" rx="2" fill="${tinta}"/>
    <rect class="barra" x="104" y="28" width="10" height="9" rx="2" fill="${tinta}"/>
    <rect class="barra" x="104" y="40" width="10" height="9" rx="2" fill="${tinta}"/></svg>`;
  b.addEventListener('click', () => elegir(i));
  pilasEl.append(b);
});
// el nombre nunca pisa las barras de carga (espacio de x 37 a 97, con aire).
// Los tres nombres llevan el mismo tamaño y espaciado: el que manda es el más largo.
function ajustarNombresPilas() {
  const textos = $$('.pila text');
  textos.forEach(t => { t.setAttribute('x', '37'); t.setAttribute('font-size', '25'); t.setAttribute('letter-spacing', '0.8'); });
  const mayor = Math.max(...textos.map(t => t.getComputedTextLength()));
  const tam = mayor > 60 ? (25 * 60 / mayor).toFixed(2) : '25';
  textos.forEach(t => t.setAttribute('font-size', tam));
}
ajustarNombresPilas();
document.fonts.ready.then(ajustarNombresPilas);
pilasEl.addEventListener('keydown', e => {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
  e.preventDefault(); const i = (sabor + d + 3) % 3; elegir(i); pilasEl.children[i].focus();
});
[...pilasEl.children].forEach((b, i) => b.tabIndex = i === 0 ? 0 : -1);

// ---------- medidor: marcas y lecturas ----------
const marcas = $('#dialMarcas');
for (let k = 0; k <= 20; k++) {
  const a = Math.PI * (1 - k / 20), mayor = k % 5 === 0, r0 = mayor ? 74 : 79, r1 = 86;
  const x0 = 110 + Math.cos(a) * r0, y0 = 112 - Math.sin(a) * r0, x1 = 110 + Math.cos(a) * r1, y1 = 112 - Math.sin(a) * r1;
  marcas.insertAdjacentHTML('beforeend', `<line class="marca${mayor ? ' mayor' : ''}" x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}"/>`);
  if (mayor) marcas.insertAdjacentHTML('beforeend', `<text class="num" x="${(110 + Math.cos(a) * 62).toFixed(1)}" y="${(116 - Math.sin(a) * 62).toFixed(1)}">${k / 4}</text>`);
}
const lecturasEl = $('#lecturas');
const filas = LECTURAS.map(l => {
  const dt = document.createElement('dt'); dt.textContent = l.nombre;
  const dd = document.createElement('dd'); dd.textContent = l.valor;
  lecturasEl.append(dt, dd); return { ...l, dt, dd };
});

// ---------- estado de sabor y texturas ----------
// El sabor elegido se guarda en la pestaña: si Safari recarga la página (lo hace cuando
// le falta memoria y luego restaura el #ancla), el usuario sigue en su sabor.
const saborGuardado = () => { try { return sessionStorage.getItem('voltio-sabor'); } catch { return null; } };
let sabor = Math.min(2, Math.max(0, +(P.get('sabor') ?? saborGuardado() ?? 0) || 0));
const etiquetas = [], fondos = [];
const anchoEtiq = movil ? 1024 : 2048;
const etiquetaDe = i => etiquetas[i] ||= etiquetaCanvas(SABORES[i], anchoEtiq);
const fondoDe = i => fondos[i] ||= fondoCanvas(SABORES[i], movil ? 720 : 1280, movil ? 1280 : 720);
const salpicadura = salpicaduraCanvas();

// ---------- lata: 3D si se puede, si no, 2D ----------
let esc = null;
if (!P.has('sin3d')) {
  try {
    const { crearEscena } = await import('./lata3d.js');
    esc = crearEscena($('#lienzo3d'), { movil });
  } catch (e) { console.warn('Sin WebGL, se usa la lata en 2D', e); esc = null; }
}
const lienzo2d = $('#lata2d');
const texEtiq = [];
async function texturaEtiqueta(i) {
  const c = await etiquetaDe(i);
  if (!esc) return c;
  return texEtiq[i] ||= esc.texDe(c);
}
async function pintar2D(i) {
  const c = lata2D(await etiquetaDe(i), SABORES[i], 900);
  lienzo2d.width = c.width; lienzo2d.height = c.height; lienzo2d.getContext('2d').drawImage(c, 0, 0);
}
if (esc) {
  esc.ponerEtiqueta(await texturaEtiqueta(sabor));
  esc.colorSabor(SABORES[sabor].base); esc.sabor = sabor; esc.prepararOrbita(sabor, SABORES[sabor]);
  salpicadura.then(c => { const t = esc.texDe(c); t.wrapS = 1001; esc.texSalpicadura(t); });
} else {
  $('#lienzo3d').hidden = true; lienzo2d.hidden = false; await pintar2D(sabor);
}
document.documentElement.dataset.lata = esc ? '3d' : '2d';

// ---------- mundo de fondo ----------
const mundo = $('#mundo'), velo = $('#velo');
let capaActual = null;
async function ponerMundo(i, desde) {
  const el = await fondoDe(i);
  const capa = document.createElement('div'); capa.className = 'capa';
  const hijo = el.tagName === 'IMG' ? el.cloneNode() : el;
  hijo.alt = '';
  capa.append(hijo); mundo.insertBefore(capa, velo);
  velo.style.opacity = SABORES[i].velo;
  const anterior = capaActual; capaActual = capa;
  if (anterior && desde && !reducido) {
    const r = Math.hypot(innerWidth, innerHeight);
    await capa.animate([{ clipPath: `circle(0px at ${desde.x}px ${desde.y}px)` }, { clipPath: `circle(${r}px at ${desde.x}px ${desde.y}px)` }],
      { duration: 1300, easing: 'cubic-bezier(.6,0,.2,1)' }).finished.catch(() => {});
  }
  if (anterior && anterior !== capaActual) anterior.remove();
}

// ---------- colores del sabor ----------
function aplicarColores(i) {
  const s = SABORES[i], r = document.documentElement.style;
  r.setProperty('--acento', s.acento); r.setProperty('--boton-fondo', s.botonFondo); r.setProperty('--boton-tinta', s.botonTinta);
  $('#descSabor').textContent = s.descripcion;
  $('#ingredientes').textContent = s.ingredientes;
  $$('.pila').forEach((b, k) => { b.setAttribute('aria-checked', k === i ? 'true' : 'false'); b.tabIndex = k === i ? 0 : -1; });
}

// nombre del sabor que rueda letra por letra (las palabras no se parten)
async function rodar(el, texto, animar = true) {
  const viejas = [...el.querySelectorAll('.l')];
  if (animar && viejas.length && !reducido) await Promise.all(viejas.map((l, k) => l.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-115%)' }], { duration: 320, delay: k * 25, easing: 'cubic-bezier(.6,0,.4,1)', fill: 'forwards' }).finished));
  el.textContent = '';
  let k = 0;
  texto.split(' ').forEach((pal, i) => {
    if (i) el.append(' ');
    const p = document.createElement('span'); p.className = 'p'; el.append(p);
    [...pal].forEach(ch => {
      const l = document.createElement('span'); l.className = 'l'; l.textContent = ch; p.append(l);
      if (animar && !reducido) l.animate([{ transform: 'translateY(115%)' }, { transform: 'translateY(0)' }], { duration: 520, delay: k * 32, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
      k++;
    });
  });
}
function textosSabor(i, animar) {
  const s = SABORES[i];
  rodar($('#nombreSabor'), s.nombre.toUpperCase(), animar); rodar($('#frutaSabor'), s.fruta, animar);
}

// ---------- cambio de sabor ----------
let piel = null; // { t, dur }
async function elegir(i) {
  if (i === sabor || piel) return;
  sabor = i; aplicarColores(i); textosSabor(i, true);
  try { sessionStorage.setItem('voltio-sabor', String(i)); } catch {}
  const centro = { x: lata.x, y: lata.y };
  ponerMundo(i, centro);
  if (esc) {
    const tex = await texturaEtiqueta(i);
    esc.cambiarPiel(tex, '#ffffff'); esc.colorSabor(SABORES[i].base);
    esc.prepararOrbita(i, SABORES[i]); esc.sabor = i; esc.salpicar();
    piel = { t: 0, dur: reducido ? 0.01 : 1.15 };
  } else {
    await pintar2D(i);
  }
}

// ---------- anclas: dónde va la lata según el scroll ----------
const anclas = $$('.ancla');
function leerAncla(a) {
  const r = a.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height,
    orbita: +(a.dataset.orbita || 0), fondo: +(a.dataset.fondo || 0), giro: +(a.dataset.giro || 0), rotz: +(a.dataset.rotz || 0), barrido: +(a.dataset.barrido || 0), pegada: a.dataset.pegada ? 1 : 0 };
}
const lerp = (a, b, t) => a + (b - a) * t;
function objetivo() {
  const c = innerHeight / 2, L = anclas.map(leerAncla);
  if (c <= L[0].y) return L[0];
  for (let k = 0; k < L.length - 1; k++) {
    const A = L[k], B = L[k + 1];
    if (c >= A.y && c <= B.y) {
      let t = (c - A.y) / Math.max(1, B.y - A.y);
      // si alguna de las dos anclas es "pegada" (un hueco al lado del texto), la lata se queda
      // en su sitio y cruza rápido en la mitad del tramo, en vez de flotar sobre el contenido
      if (A.pegada || B.pegada) t = suave(clamp((t - 0.38) / 0.24));
      const o = {}; for (const key in A) o[key] = lerp(A[key], B[key], t);
      o.t = t; return o;
    }
  }
  return L[L.length - 1];
}

// ---------- estado de la lata ----------
const lata = { x: innerWidth / 2, y: innerHeight / 2, h: innerHeight * 0.6, rotY: 0, rotX: 0, rotZ: 0, orbita: 0, orbitaVel: 0, fondo: 0, barrido: 0 };
let primera = true;
const raton = { x: 0, y: 0, tx: 0, ty: 0 };
const giro = { ang: 0, vel: 0, arrastrando: false, ultX: 0, ultT: 0, idle: 0 };
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { raton.tx = e.clientX / innerWidth * 2 - 1; raton.ty = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
const zona = $('.arrastre');
zona.addEventListener('pointerdown', e => { giro.arrastrando = true; giro.ultX = e.clientX; giro.ultT = performance.now(); giro.vel = 0; zona.setPointerCapture(e.pointerId); });
zona.addEventListener('pointermove', e => {
  if (!giro.arrastrando) return;
  const ahora = performance.now(), dx = e.clientX - giro.ultX, dtm = Math.max(8, ahora - giro.ultT);
  const d = dx * 0.011; giro.ang += d; giro.vel = lerp(giro.vel, d / (dtm / 1000), 0.5);
  giro.ultX = e.clientX; giro.ultT = ahora;
});
const soltar = () => { giro.arrastrando = false; };
zona.addEventListener('pointerup', soltar); zona.addEventListener('pointercancel', () => { giro.arrastrando = false; giro.vel = 0; });

// ---------- intro: croquis eléctrico y carga ----------
const croquis = $('#croquis'), cg = croquis.getContext('2d');
const intro = { inicio: performance.now(), t: sinIntro ? 99 : 0, croquis: 0, nivel: sinIntro ? 1 : 0, listo: sinIntro };
let ruidoT = 0, ruidoSem = [];
function dibujarCroquis(prog, alfa) {
  cg.clearRect(0, 0, croquis.width, croquis.height);
  if (alfa <= 0 || prog <= 0) return;
  const k = croquis.width / innerWidth;
  let pts;
  if (esc) {
    const s = esc.silueta();
    pts = [...s.izq, ...s.tapa.slice(0, 21).reverse(), ...s.der.slice().reverse()];
    // cierra por abajo
    pts.push(s.izq[0]);
  } else {
    const w = lata.h * 0.4, x0 = lata.x - w / 2, y0 = lata.y - lata.h / 2;
    pts = [[x0, y0 + lata.h], [x0, y0 + lata.h * 0.09], [x0 + w, y0 + lata.h * 0.09], [x0 + w, y0 + lata.h], [x0, y0 + lata.h]];
  }
  const largos = [0]; for (let i = 1; i < pts.length; i++) largos.push(largos[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = largos[largos.length - 1], hasta = total * prog;
  if (performance.now() - ruidoT > 55) { ruidoT = performance.now(); ruidoSem = pts.map(() => Math.random() - 0.5); }
  const camino = [];
  for (let i = 0; i < pts.length; i++) {
    if (largos[i] > hasta) { const a = pts[i - 1], b = pts[i], f = (hasta - largos[i - 1]) / Math.max(1e-6, largos[i] - largos[i - 1]); camino.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); break; }
    const j = (ruidoSem[i] || 0) * 3.2; camino.push([pts[i][0] + j, pts[i][1] - j * 0.5]);
  }
  const acento = getComputedStyle(document.documentElement).getPropertyValue('--acento').trim() || '#F8D645';
  cg.save(); cg.scale(k, k); cg.lineJoin = 'round'; cg.lineCap = 'round'; cg.globalAlpha = alfa;
  const trazo = (w, c, a) => { cg.beginPath(); camino.forEach(([x, y], i) => i ? cg.lineTo(x, y) : cg.moveTo(x, y)); cg.lineWidth = w; cg.strokeStyle = c; cg.globalAlpha = a * alfa; cg.stroke(); };
  trazo(9, acento, 0.12); trazo(3.5, acento, 0.5); trazo(1.4, '#FFFBEA', 1);
  // cabeza del rayo con chispas
  if (prog < 1) {
    const [hx, hy] = camino[camino.length - 1];
    cg.globalAlpha = alfa; cg.fillStyle = '#FFFBEA'; cg.beginPath(); cg.arc(hx, hy, 3.5, 0, 7); cg.fill();
    cg.strokeStyle = acento; cg.lineWidth = 1.2;
    for (let n = 0; n < 4; n++) { const a = Math.random() * 6.28, l = 6 + Math.random() * 14; cg.beginPath(); cg.moveTo(hx, hy); cg.lineTo(hx + Math.cos(a) * l * 0.5 + (Math.random() - 0.5) * 6, hy + Math.sin(a) * l * 0.5); cg.lineTo(hx + Math.cos(a) * l, hy + Math.sin(a) * l); cg.stroke(); }
  }
  cg.restore();
}

// ---------- texto que se abre alrededor de la lata ----------
const textoAbierto = $('#textoAbierto'), cajaTexto = $('.texto-carga'), seccionCarga = $('#carga');
let posLetras = [], lineasAbierto = [], tamLetra = 60;
function medirLetras() {
  textoAbierto.style.transform = 'none';
  letrasAbierto.forEach(l => l.style.transform = 'none');
  const base = textoAbierto.getBoundingClientRect();
  posLetras = letrasAbierto.map(l => { const r = l.getBoundingClientRect(); return [r.left - base.left + r.width / 2, r.top - base.top + r.height / 2]; });
  tamLetra = parseFloat(getComputedStyle(textoAbierto).fontSize) || 60;
  // letras agrupadas por renglón y ordenadas de izquierda a derecha
  const filas = new Map();
  posLetras.forEach((p, i) => { const k = Math.round(p[1] / (tamLetra * 0.5)); if (!filas.has(k)) filas.set(k, []); filas.get(k).push(i); });
  lineasAbierto = [...filas.values()].map(f => f.sort((a, b) => posLetras[a][0] - posLetras[b][0]));
}
const despl = [], opac = [];
function abrirTexto(prog) {
  const caja = cajaTexto.getBoundingClientRect();
  const alto = textoAbierto.offsetHeight;
  const y = lerp(caja.height * 0.62, -alto - caja.height * 0.05, clamp(prog / 0.92));
  textoAbierto.style.transform = `translateY(${y.toFixed(1)}px)`;
  const ox = caja.left, oy = caja.top + y;
  const mitad = lata.h * 0.2 + (movil ? 10 : 26), mv = lata.h * 0.5 + 10;
  // 1) empuje deseado (el mismo movimiento de antes, pero sin corte brusco en la cola)
  letrasAbierto.forEach((l, i) => {
    const lx = ox + posLetras[i][0], ly = oy + posLetras[i][1];
    const dy = Math.abs(ly - lata.y), wy = clamp((mv + 30 - dy) / 50);
    const dx = lx - lata.x, ax = Math.abs(dx);
    if (wy <= 0) { despl[i] = 0; opac[i] = -1; return; }
    const fuera = Math.max(0, ax - mitad);
    const cola = clamp((mitad * 4 - ax) / mitad);
    const empuje = (ax < mitad ? (mitad - ax) * 0.6 + mitad * 0.3 : mitad * 0.3 * Math.exp(-fuera / (mitad * 1.6)) * cola) * wy;
    despl[i] = Math.sign(dx || 1) * empuje;
    opac[i] = ax < mitad ? clamp(1 - wy * 1.6) : clamp(0.55 + fuera / (mitad * 0.6) * 0.45 + (1 - wy));
  });
  // 2) por renglón, ninguna letra visible puede acercarse a su vecina más de un margen mínimo.
  //    Las que están apagadas detrás de la lata tienen más tolerancia.
  const margen = tamLetra * 0.01;
  const tol = (a, b) => margen + tamLetra * 0.4 * clamp((0.35 - Math.min(Math.max(opac[a], 0), Math.max(opac[b], 0))) / 0.35);
  for (const fila of lineasAbierto) {
    if (!fila.some(i => opac[i] >= 0)) continue;
    const corte = fila.findIndex(i => ox + posLetras[i][0] >= lata.x);
    const ini = corte < 0 ? fila.length : corte;
    for (let k = ini + 1; k < fila.length; k++) { // lado derecho, hacia afuera
      const a = fila[k - 1], b = fila[k];
      const minimo = posLetras[a][0] + despl[a] + (posLetras[b][0] - posLetras[a][0]) - tol(a, b);
      if (posLetras[b][0] + despl[b] < minimo) despl[b] = minimo - posLetras[b][0];
    }
    for (let k = ini - 2; k >= 0; k--) { // lado izquierdo, hacia afuera
      const a = fila[k + 1], b = fila[k];
      const maximo = posLetras[a][0] + despl[a] - (posLetras[a][0] - posLetras[b][0]) + tol(a, b);
      if (posLetras[b][0] + despl[b] > maximo) despl[b] = maximo - posLetras[b][0];
    }
  }
  // 3) aplicar
  letrasAbierto.forEach((l, i) => {
    if (Math.abs(despl[i]) < 0.05 && opac[i] < 0) { if (l._a) { l.style.transform = ''; l.style.opacity = ''; l._a = 0; } return; }
    l.style.transform = `translateX(${despl[i].toFixed(1)}px)`;
    l.style.opacity = opac[i] < 0 ? '' : opac[i].toFixed(2); l._a = 1;
  });
}

// ---------- medidor ----------
const aguja = $('#aguja'), dialLleno = $('#dialLleno'), pNombre = $('#pantallaNombre'), pValor = $('#pantallaValor');
let ultimaLectura = -2;
function medidor(prog) {
  const n = clamp(prog / 0.85);
  aguja.style.transform = `rotate(${(-90 + 180 * suave(n)).toFixed(2)}deg)`;
  dialLleno.style.strokeDashoffset = (283 * (1 - suave(n))).toFixed(1);
  let ult = -1;
  filas.forEach((f, k) => { const viva = prog >= f.umbral; f.dt.classList.toggle('viva', viva); f.dd.classList.toggle('viva', viva); if (viva) ult = k; });
  if (ult !== ultimaLectura) {
    ultimaLectura = ult;
    if (ult < 0) { pNombre.textContent = 'Carga'; }
    else { pNombre.textContent = filas[ult].nombre; pValor.textContent = filas[ult].valor; }
  }
  if (ult < 0) pValor.textContent = `${Math.round(suave(n) * 100)} %`;
}

// ---------- chispas del pie ----------
const chispas = $('#chispas'), chg = chispas.getContext('2d'), marcaPie = $('.pie-marca');
let arcos = [], particulas = [], ultArco = 0, cajasPie = [];
function medirPie() { const b = marcaPie.getBoundingClientRect(); cajasPie = letrasPie.map(l => { const r = l.getBoundingClientRect(); return { x0: r.left - b.left, x1: r.right - b.left, y0: r.top - b.top + r.height * 0.18, y1: r.bottom - b.top - r.height * 0.18 }; }); }
function chispaEn(px, py) {
  const ahora = performance.now(); if (ahora - ultArco < 70) return; ultArco = ahora;
  // el hueco entre letras más cercano al puntero
  let mejor = -1, d = 1e9;
  for (let i = 0; i < cajasPie.length - 1; i++) { const gx = (cajasPie[i].x1 + cajasPie[i + 1].x0) / 2, dd = Math.abs(gx - px); if (dd < d) { d = dd; mejor = i; } }
  if (mejor < 0 || d > 220) return;
  const A = cajasPie[mejor], B = cajasPie[mejor + 1];
  // no saltar por detrás de la lata
  const b = marcaPie.getBoundingClientRect(), gx = b.left + (A.x1 + B.x0) / 2;
  if (Math.abs(gx - lata.x) < lata.h * 0.24) return;
  const wa = A.x1 - A.x0, wb = B.x1 - B.x0;
  const y = clamp(py + (Math.random() - 0.5) * 60, A.y0, A.y1), y2 = clamp(y + (Math.random() - 0.5) * 80, B.y0, B.y1);
  const pts = [[A.x1 - wa * 0.16, y], [B.x0 + wb * 0.16, y2]];
  for (let it = 0; it < 4; it++) for (let i = pts.length - 1; i > 0; i--) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); pts.splice(i, 0, [(a[0] + b[0]) / 2 + (Math.random() - 0.5) * l * 0.15, (a[1] + b[1]) / 2 + (Math.random() - 0.5) * l * 0.5]); }
  arcos.push({ pts, vida: 0.32 });
  for (let n = 0; n < 6; n++) particulas.push({ x: pts[0][0], y: pts[0][1], vx: (Math.random() - 0.5) * 260, vy: -60 - Math.random() * 200, vida: 0.5 + Math.random() * 0.4 });
  for (const l of [letrasPie[mejor], letrasPie[mejor + 1]]) { l.classList.add('chispa'); clearTimeout(l._t); l._t = setTimeout(() => l.classList.remove('chispa'), 320); }
}
marcaPie.addEventListener('pointermove', e => { const b = marcaPie.getBoundingClientRect(); chispaEn(e.clientX - b.left, e.clientY - b.top); }, { passive: true });
marcaPie.addEventListener('pointerdown', e => { const b = marcaPie.getBoundingClientRect(); ultArco = 0; chispaEn(e.clientX - b.left, e.clientY - b.top); }, { passive: true });
function dibujarChispas(dt) {
  if (!arcos.length && !particulas.length) return;
  const k = chispas.width / chispas.clientWidth;
  chg.setTransform(k, 0, 0, k, 0, 0); chg.clearRect(0, 0, chispas.clientWidth, chispas.clientHeight);
  const acento = getComputedStyle(document.documentElement).getPropertyValue('--acento').trim();
  chg.lineJoin = 'round'; chg.lineCap = 'round';
  arcos = arcos.filter(a => (a.vida -= dt) > 0);
  arcos.forEach(a => {
    const al = a.vida / 0.32;
    const t = (w, c, o) => { chg.beginPath(); a.pts.forEach(([x, y], i) => i ? chg.lineTo(x, y) : chg.moveTo(x, y)); chg.lineWidth = w; chg.strokeStyle = c; chg.globalAlpha = o * al; chg.stroke(); };
    t(8, acento, 0.15); t(3, acento, 0.7); t(1.2, '#FFFBEA', 1);
  });
  particulas = particulas.filter(p => (p.vida -= dt) > 0);
  chg.fillStyle = acento;
  particulas.forEach(p => { p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; chg.globalAlpha = Math.min(1, p.vida * 2); chg.fillRect(p.x, p.y, 2.5, 2.5); });
  chg.globalAlpha = 1;
}

// ---------- tamaños ----------
function medir() {
  movil = innerWidth <= 760;
  // en celular el medidor ocupa la parte de arriba: la lata se queda en su hueco de abajo
  // en vez de seguir el centro de la pantalla (que cae encima de la nota del medidor)
  const anclaCarga = $('.ancla-carga');
  if (movil) anclaCarga.dataset.pegada = '1'; else delete anclaCarga.dataset.pegada;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  croquis.width = Math.round(innerWidth * dpr); croquis.height = Math.round(innerHeight * dpr);
  if (esc) esc.medir(innerWidth, innerHeight);
  ajustarGigantes(); medirLetras(); medirPie();
  chispas.width = Math.round(chispas.clientWidth * dpr); chispas.height = Math.round(chispas.clientHeight * dpr);
}
let tMedir; addEventListener('resize', () => { clearTimeout(tMedir); tMedir = setTimeout(medir, 120); });
medir();

// ---------- arranque ----------
aplicarColores(sabor); textosSabor(sabor, false);
await ponerMundo(sabor);
if (P.has('at')) { scrollTo(0, +P.get('at')); }
if (sinIntro) { document.body.classList.remove('cargando'); $('.inicio .gigante').classList.add('encendida'); }

// ---------- bucle ----------
const cabecera = $('.cabecera');
let tPrev = performance.now(), reloj = 0;
function cuadro(ahora) {
  const dt = Math.min(0.05, (ahora - tPrev) / 1000); tPrev = ahora; reloj += dt;
  // intro
  if (!intro.listo) {
    intro.t = (ahora - intro.inicio) / 1000 * VEL; // reloj real: aunque el equipo vaya lento, la intro dura lo mismo
    intro.croquis = clamp((intro.t - 0.3) / 1.7);
    intro.nivel = suave(clamp((intro.t - 1.9) / 1.7));
    if (intro.t > 2.9 && !intro.letras) { intro.letras = 1; $('.inicio .gigante').classList.add('encendida'); }
    if (intro.t > 3.4 && !intro.salpico) { intro.salpico = 1; document.body.classList.remove('cargando'); if (esc) esc.salpicar(); }
    if (intro.t > 4.4) intro.listo = true;
  }
  const alfaCroquis = intro.listo ? 0 : 1 - clamp((intro.t - 2.7) / 0.9);
  // objetivo según el scroll
  const o = objetivo();
  const ent = intro.listo ? 1 : clamp((intro.t - 3.2) / 1.2);
  if (primera) { Object.assign(lata, { x: o.x, y: o.y, h: o.h }); primera = false; }
  const k = 7;
  lata.x = amort(lata.x, o.x, k, dt); lata.y = amort(lata.y, o.y, k, dt); lata.h = amort(lata.h, o.h, k, dt);
  lata.rotZ = amort(lata.rotZ, o.rotz, 4, dt);
  lata.orbita = amort(lata.orbita, o.orbita * ent, 3, dt);
  lata.fondo = amort(lata.fondo, o.fondo * ent, 3, dt);
  lata.barrido = amort(lata.barrido, o.barrido, 4, dt);
  mundo.style.opacity = lata.fondo.toFixed(3);
  // giro: mouse + arrastre con inercia + vaivén
  raton.x = amort(raton.x, raton.tx, 3, dt); raton.y = amort(raton.y, raton.ty, 3, dt);
  if (!giro.arrastrando) { giro.ang += giro.vel * dt; giro.vel *= Math.exp(-dt * 2.0); }
  giro.idle += dt * o.giro;
  if (o.giro < 0.05) { const frente = Math.round(giro.idle / (Math.PI * 2)) * Math.PI * 2; giro.idle = amort(giro.idle, frente, 1.2, dt); }
  const vaiven = reducido ? 0 : Math.sin(reloj * 0.45) * 0.18;
  lata.rotY = -0.18 + vaiven + raton.x * 0.5 + giro.ang + giro.idle;
  lata.rotX = 0.06 + raton.y * 0.12;
  lata.orbitaVel = Math.min(3, Math.abs(giro.vel) * 0.3);
  cabecera.classList.toggle('solida', scrollY > 40);

  // medidor y texto abierto (solo si la sección se ve)
  const rc = seccionCarga.getBoundingClientRect();
  if (rc.bottom > 0 && rc.top < innerHeight) {
    const prog = clamp(-rc.top / Math.max(1, rc.height - innerHeight));
    medidor(prog); abrirTexto(prog);
    if (esc) esc.uniformes.uBarrido.value = lata.barrido > 0.05 ? lerp(-0.72, 0.72, clamp(prog / 0.85)) : -5;
  } else if (esc) esc.uniformes.uBarrido.value = -5;

  if (esc) {
    esc.uniformes.uNivel.value = intro.listo ? 5 : lerp(-0.74, 0.74, intro.nivel);
    if (piel) {
      piel.t += dt; const f = clamp(piel.t / piel.dur);
      esc.uniformes.uMezcla.value = lerp(-0.15, 1.15, suave(f));
      esc.uniformes.uDestello.value = Math.sin(f * Math.PI) * 1.2 + 0.2;
      if (f >= 1) { esc.terminarPiel(); piel = null; }
    }
    esc.dibujar(lata, dt, reloj);
  } else {
    const H = 900, W = lienzo2d.width, s = lata.h / H;
    lienzo2d.style.transform = `translate(${(lata.x - W / 2).toFixed(1)}px, ${(lata.y - H / 2).toFixed(1)}px) rotate(${(lata.rotZ + raton.x * 0.04).toFixed(3)}rad) scale(${s.toFixed(4)})`;
    lienzo2d.style.clipPath = intro.listo ? '' : `inset(${((1 - intro.nivel) * 100).toFixed(1)}% 0 0 0)`;
  }
  dibujarCroquis(intro.croquis, alfaCroquis);
  dibujarChispas(dt);
  requestAnimationFrame(cuadro);
}
intro.inicio = performance.now();
requestAnimationFrame(cuadro);
window.__voltio = { lata, intro, giro, get sabor() { return sabor; }, elegir, esc };
