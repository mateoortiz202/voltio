// Ingredientes en 3D para la órbita: rodajas de limón con grosor, hojas
// dobladas por la vena, moras hechas de granitos brillantes, maracuyá partido
// con semillas en su pulpa y gotas de agua. Todo se dibuja por código.
// Cada pieza mide más o menos 1 unidad de diámetro.
import * as THREE from 'three';

const lienzo = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const azar = sem => () => { sem = (sem * 16807) % 2147483647; return (sem - 1) / 2147483646; };
const cache = new Map();
const una = (clave, crear) => { if (!cache.has(clave)) cache.set(clave, crear()); return cache.get(clave); };
const texDe = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const bumpDe = c => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };

// ---------------- LIMÓN ----------------
function caraLimon(S) {
  const c = lienzo(S), g = c.getContext('2d'), m = S / 2, r = azar(77);
  const anillo = (rad, c0, c1) => { const gr = g.createRadialGradient(m, m, rad * 0.8, m, m, rad); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.beginPath(); g.arc(m, m, rad, 0, 7); g.fillStyle = gr; g.fill(); };
  anillo(S * 0.5, '#4e9a22', '#2b6a12');          // cáscara
  anillo(S * 0.47, '#a9cf52', '#7fb23a');         // borde interno de la cáscara
  anillo(S * 0.445, '#f6f7e4', '#e9efc8');        // parte blanca
  const gajos = 10, rIn = S * 0.035, rOut = S * 0.425;
  for (let k = 0; k < gajos; k++) {
    const a0 = (k / gajos) * Math.PI * 2 + 0.045, a1 = ((k + 1) / gajos) * Math.PI * 2 - 0.045, am = (a0 + a1) / 2;
    g.save();
    g.beginPath(); g.moveTo(m + Math.cos(am) * rIn, m + Math.sin(am) * rIn); g.arc(m, m, rOut, a0, a1); g.closePath();
    const gr = g.createRadialGradient(m, m, rIn, m, m, rOut);
    gr.addColorStop(0, '#eef6b4'); gr.addColorStop(0.55, '#cfe577'); gr.addColorStop(1, '#a8cf4a');
    g.fillStyle = gr; g.fill(); g.clip();
    // vesículas de jugo: gotitas alargadas hacia afuera
    for (let v = 0; v < 70; v++) {
      const a = a0 + r() * (a1 - a0), d = rIn + Math.pow(r(), 0.7) * (rOut - rIn);
      const x = m + Math.cos(a) * d, y = m + Math.sin(a) * d, l = S * (0.018 + r() * 0.03), w = S * (0.006 + r() * 0.006);
      g.beginPath(); g.ellipse(x, y, l, w, a, 0, 7);
      g.fillStyle = r() < 0.55 ? `rgba(255,255,225,${0.35 + r() * 0.4})` : `rgba(120,160,30,${0.18 + r() * 0.2})`; g.fill();
    }
    g.restore();
    // membrana entre gajos
    g.strokeStyle = 'rgba(250,252,235,.9)'; g.lineWidth = S * 0.008;
    g.beginPath(); g.moveTo(m + Math.cos(a0 - 0.045) * rIn, m + Math.sin(a0 - 0.045) * rIn); g.lineTo(m + Math.cos(a0 - 0.045) * rOut, m + Math.sin(a0 - 0.045) * rOut); g.stroke();
  }
  // centro y brillos de humedad
  g.beginPath(); g.arc(m, m, S * 0.04, 0, 7); g.fillStyle = '#f4f6dc'; g.fill();
  for (let k = 0; k < 26; k++) { const a = r() * 6.28, d = S * (0.08 + r() * 0.32); g.beginPath(); g.arc(m + Math.cos(a) * d, m + Math.sin(a) * d, S * (0.004 + r() * 0.007), 0, 7); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(); }
  return c;
}
function limon(movil) {
  const geo = una('limonGeo', () => new THREE.CylinderGeometry(0.5, 0.5, 0.085, movil ? 32 : 56, 1));
  const mats = una('limonMat', () => {
    const cara = texDe(caraLimon(movil ? 256 : 512));
    const pulpa = new THREE.MeshPhysicalMaterial({ map: cara, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, emissive: 0xffffff, emissiveMap: cara, emissiveIntensity: 0.18 });
    const cascara = new THREE.MeshPhysicalMaterial({ color: 0x3f8a1c, roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.3 });
    return [cascara, pulpa, pulpa];
  });
  const m = new THREE.Mesh(geo, mats); m.rotation.x = Math.PI / 2;
  const g = new THREE.Group(); g.add(m); return g;
}

// ---------------- HOJAS ----------------
// Silueta y venas en un lienzo; la geometría es una malla doblada por la vena central.
function lienzoHoja(tipo, S) {
  const menta = tipo === 'hierbabuena';
  const c = lienzo(S), g = c.getContext('2d'), b = lienzo(S), gb = b.getContext('2d'), r = azar(menta ? 11 : 29);
  const largo = S * 0.46, ancho = S * (menta ? 0.27 : 0.2), dientes = menta ? 14 : 20, m = S / 2;
  const borde = [];
  const ancho_t = t => Math.sin(Math.PI * Math.pow(t, menta ? 0.75 : 0.9)) * (1 - t * 0.15) * ancho;
  for (let i = 0; i <= dientes * 2; i++) {
    const t = i / (dientes * 2), y = m + largo - t * largo * 2, w = ancho_t(t) + (i % 2 ? S * (menta ? 0.012 : 0.016) : 0) * Math.sin(Math.PI * t);
    borde.push([w, y]);
  }
  const silueta = ctx => { ctx.beginPath(); ctx.moveTo(m, m + largo); borde.forEach(([w, y]) => ctx.lineTo(m + w, y)); for (let i = borde.length - 1; i >= 0; i--) ctx.lineTo(m - borde[i][0], borde[i][1]); ctx.closePath(); };
  // color base
  silueta(g);
  const gr = g.createLinearGradient(m - ancho, 0, m + ancho, 0);
  if (menta) { gr.addColorStop(0, '#2f9a4f'); gr.addColorStop(0.5, '#4cc06a'); gr.addColorStop(1, '#258043'); }
  else { gr.addColorStop(0, '#2c5e22'); gr.addColorStop(0.5, '#3f7a2c'); gr.addColorStop(1, '#22501b'); }
  g.fillStyle = gr; g.fill();
  // relieve: base gris media, venas hundidas, entre venas abombado
  gb.fillStyle = '#000'; gb.fillRect(0, 0, S, S); silueta(gb); gb.fillStyle = '#808080'; gb.fill();
  g.save(); silueta(g); g.clip(); gb.save(); silueta(gb); gb.clip();
  const pares = menta ? 7 : 9;
  for (let k = 0; k < pares; k++) {
    const t = (k + 0.6) / (pares + 0.5), y0 = m + largo - t * largo * 2;
    for (const sg of [-1, 1]) {
      const fin = ancho_t(Math.min(0.98, t + 0.12)) * 0.92;
      const camino = ctx => { ctx.beginPath(); ctx.moveTo(m, y0); ctx.quadraticCurveTo(m + sg * fin * 0.45, y0 - S * 0.03, m + sg * fin, y0 - S * (menta ? 0.075 : 0.06)); };
      // abombado entre venas (más fuerte en la hierbabuena, que es arrugada)
      if (menta) for (let q = 0; q < 3; q++) {
        const px = m + sg * fin * (0.25 + q * 0.27), py = y0 + S * 0.03, rr = S * 0.035;
        const rg = gb.createRadialGradient(px, py, 0, px, py, rr); rg.addColorStop(0, 'rgba(255,255,255,.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); gb.fillStyle = rg; gb.fillRect(px - rr, py - rr, rr * 2, rr * 2);
        const cg = g.createRadialGradient(px, py, 0, px, py, rr); cg.addColorStop(0, 'rgba(170,255,190,.16)'); cg.addColorStop(1, 'rgba(170,255,190,0)'); g.fillStyle = cg; g.fillRect(px - rr, py - rr, rr * 2, rr * 2);
      }
      camino(g); g.strokeStyle = menta ? 'rgba(200,255,210,.45)' : 'rgba(170,210,140,.35)'; g.lineWidth = S * 0.006; g.stroke();
      camino(gb); gb.strokeStyle = '#303030'; gb.lineWidth = S * 0.012; gb.stroke();
    }
  }
  g.beginPath(); g.moveTo(m, m + largo); g.lineTo(m, m - largo * 0.95); g.strokeStyle = menta ? 'rgba(215,255,220,.7)' : 'rgba(180,220,150,.55)'; g.lineWidth = S * 0.012; g.stroke();
  gb.beginPath(); gb.moveTo(m, m + largo); gb.lineTo(m, m - largo * 0.95); gb.strokeStyle = '#202020'; gb.lineWidth = S * 0.02; gb.stroke();
  // vellosidad/brillo fino
  for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(255,255,255,${r() * 0.05})`; g.fillRect(r() * S, r() * S, 2, 2); }
  g.restore(); gb.restore();
  return { mapa: c, relieve: b };
}
function hoja(tipo, movil) {
  const menta = tipo === 'hierbabuena';
  const geo = una('hojaGeo', () => {
    const geo = new THREE.PlaneGeometry(1, 1, movil ? 14 : 24, movil ? 18 : 32), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      p.setZ(i, -Math.abs(x) * 0.55 * (0.6 + 0.4 * Math.cos(y * 2.4)) + y * y * 0.35 + Math.sin(y * 9 + x * 3) * 0.012);
    }
    geo.computeVertexNormals(); return geo;
  });
  const mat = una('hojaMat' + tipo, () => {
    const { mapa, relieve } = lienzoHoja(tipo, movil ? 256 : 512);
    return new THREE.MeshPhysicalMaterial({ map: texDe(mapa), bumpMap: bumpDe(relieve), bumpScale: menta ? 3 : 1.6, alphaTest: 0.5, side: THREE.DoubleSide,
      roughness: menta ? 0.55 : 0.42, sheen: menta ? 0.6 : 0.2, sheenColor: new THREE.Color(0xc8ffd0), sheenRoughness: 0.5, clearcoat: menta ? 0 : 0.4, clearcoatRoughness: 0.4 });
  });
  const tallo = una('tallo', () => new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.14, 6), new THREE.MeshStandardMaterial({ color: 0x4d7a2a, roughness: 0.6 })));
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat));
  const t = tallo.clone(); t.position.set(0, -0.53, 0.06); t.rotation.x = 0.3; g.add(t);
  return g;
}

// ---------------- MORA ----------------
function mora(movil, semilla) {
  const r = azar(semilla * 131 + 7);
  const n = movil ? 46 : 74;
  const geoGrano = una('grano', () => new THREE.SphereGeometry(1, movil ? 10 : 14, movil ? 8 : 10));
  const matGrano = una('granoMat', () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.4, sheenColor: new THREE.Color(0x9b3a8a) }));
  const granos = new THREE.InstancedMesh(geoGrano, matGrano, n);
  const o = new THREE.Object3D(), col = new THREE.Color(), oro = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2, rr = Math.sqrt(1 - y * y), a = i * oro;
    const ex = Math.cos(a) * rr, ez = Math.sin(a) * rr;
    const forma = 1 - 0.18 * Math.max(0, y); // más angosta arriba, donde va el cáliz
    o.position.set(ex * 0.27 * forma, y * 0.36, ez * 0.27 * forma);
    o.scale.setScalar(0.085 + r() * 0.022);
    o.updateMatrix(); granos.setMatrixAt(i, o.matrix);
    const k = r();
    granos.setColorAt(i, col.setRGB(0.09 + k * 0.1, 0.01 + k * 0.015, 0.11 + k * 0.08).convertSRGBToLinear());
  }
  const centro = new THREE.Mesh(una('nucleo', () => new THREE.SphereGeometry(0.29, 16, 12)), una('nucleoMat', () => new THREE.MeshStandardMaterial({ color: 0x14030f, roughness: 0.6 })));
  centro.scale.set(0.95, 1.2, 0.95);
  // cáliz de cinco puntas y rabito
  const caliz = new THREE.Mesh(una('caliz', () => {
    const s = new THREE.Shape(); const p = 5;
    for (let i = 0; i <= p * 2; i++) { const a = (i / (p * 2)) * Math.PI * 2, rad = i % 2 ? 0.05 : 0.2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad); }
    return new THREE.ShapeGeometry(s);
  }), una('calizMat', () => new THREE.MeshStandardMaterial({ color: 0x5c7a2c, roughness: 0.7, side: THREE.DoubleSide })));
  caliz.rotation.x = -Math.PI / 2; caliz.position.y = 0.36;
  const rabo = una('tallo', () => new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.14, 6), new THREE.MeshStandardMaterial({ color: 0x4d7a2a, roughness: 0.6 }))).clone();
  rabo.position.y = 0.43;
  const g = new THREE.Group(); g.add(centro, granos, caliz, rabo); g.scale.setScalar(1.15);
  return g;
}

// ---------------- MARACUYÁ ----------------
function pielMaracuya(S) {
  const c = lienzo(S), g = c.getContext('2d'), bm = lienzo(S), gb = bm.getContext('2d'), r = azar(5);
  const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, '#e9b80f'); gr.addColorStop(0.6, '#f0c21a'); gr.addColorStop(1, '#c98f08'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  gb.fillStyle = '#808080'; gb.fillRect(0, 0, S, S);
  // manchas verdosas y pecas blancas típicas del maracuyá amarillo
  for (let k = 0; k < 40; k++) { const x = r() * S, y = r() * S, rr = S * (0.04 + r() * 0.1); const rg = g.createRadialGradient(x, y, 0, x, y, rr); rg.addColorStop(0, 'rgba(170,120,10,.25)'); rg.addColorStop(1, 'rgba(150,150,20,0)'); g.fillStyle = rg; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (let k = 0; k < 1400; k++) { const x = r() * S, y = r() * S, rr = 0.8 + r() * 2.2; g.fillStyle = `rgba(255,248,200,${0.35 + r() * 0.5})`; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); gb.fillStyle = 'rgba(200,200,200,.8)'; gb.beginPath(); gb.arc(x, y, rr, 0, 7); gb.fill(); }
  // arrugas suaves
  for (let k = 0; k < 60; k++) { gb.strokeStyle = `rgba(40,40,40,${0.2 + r() * 0.3})`; gb.lineWidth = 1 + r() * 3; gb.beginPath(); let x = r() * S, y = r() * S; gb.moveTo(x, y); for (let q = 0; q < 5; q++) { x += (r() - 0.5) * S * 0.12; y += (r() - 0.5) * S * 0.12; gb.lineTo(x, y); } gb.stroke(); }
  return { mapa: c, relieve: bm };
}
function pulpaMaracuya(S) {
  const c = lienzo(S), g = c.getContext('2d'), m = S / 2;
  const gr = g.createRadialGradient(m, m, 0, m, m, m); gr.addColorStop(0, '#ffb21a'); gr.addColorStop(0.8, '#f59a0e'); gr.addColorStop(0.93, '#fff1c8'); gr.addColorStop(1, '#f7e6b0');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  return c;
}
function maracuya(movil, semilla) {
  const r = azar(semilla * 71 + 3);
  const segs = movil ? 28 : 44;
  const casco = new THREE.Mesh(una('mcGeo', () => new THREE.SphereGeometry(0.5, segs, segs / 2, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)),
    una('mcPiel', () => { const pm = pielMaracuya(movil ? 256 : 512); return new THREE.MeshPhysicalMaterial({ map: texDe(pm.mapa), bumpMap: bumpDe(pm.relieve), bumpScale: 2.5, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25 }); }));
  const dentro = new THREE.Mesh(una('mcGeo', () => null), una('mcBlanco', () => new THREE.MeshStandardMaterial({ color: 0xf3e7c2, roughness: 0.8, side: THREE.BackSide })));
  dentro.scale.setScalar(0.96);
  // cara cortada: pulpa con semillas (la boca mira hacia +y)
  const cara = new THREE.Mesh(una('mcCara', () => new THREE.CircleGeometry(0.485, segs)),
    una('mcPulpa', () => new THREE.MeshPhysicalMaterial({ map: texDe(pulpaMaracuya(256)), roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 })));
  cara.rotation.x = -Math.PI / 2; cara.position.y = -0.03;
  const n = movil ? 18 : 30;
  const sacos = new THREE.InstancedMesh(una('saco', () => new THREE.SphereGeometry(1, 12, 8)),
    una('sacoMat', () => new THREE.MeshPhysicalMaterial({ color: 0xffb81c, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.5, emissive: 0xff8a00, emissiveIntensity: 0.12 })), n);
  const pepas = new THREE.InstancedMesh(una('pepa', () => new THREE.SphereGeometry(1, 10, 6)), una('pepaMat', () => new THREE.MeshPhysicalMaterial({ color: 0x120c06, roughness: 0.25, clearcoat: 1 })), n);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 0.36, x = Math.cos(a) * d, z = Math.sin(a) * d;
    o.position.set(x, -0.02, z); o.rotation.set(r() * 0.6, r() * 6.28, r() * 0.6); o.scale.set(0.07, 0.045, 0.06); o.updateMatrix(); sacos.setMatrixAt(i, o.matrix);
    o.scale.set(0.042, 0.024, 0.032); o.position.y = 0.0; o.updateMatrix(); pepas.setMatrixAt(i, o.matrix);
  }
  sacos.renderOrder = 2;
  const g = new THREE.Group(); g.add(casco, dentro, cara, pepas, sacos);
  const marco = new THREE.Group(); marco.add(g); marco.rotation.x = 1.25; // la boca (que mira a +y) gira hacia la cámara
  const fuera = new THREE.Group(); fuera.add(marco); fuera.userData.frente = true; // se mece en vez de dar vueltas
  return fuera;
}

function semillaSuelta(semilla) {
  const pepa = new THREE.Mesh(una('pepa', () => null), una('pepaMat', () => null)); pepa.scale.set(0.24, 0.13, 0.17);
  const saco = new THREE.Mesh(una('saco', () => null), una('sacoMat', () => null)); saco.scale.set(0.42, 0.3, 0.36); saco.renderOrder = 2;
  const g = new THREE.Group(); g.add(pepa, saco); g.rotation.z = semilla; return g;
}

// ---------------- GOTA ----------------
function gota(sabor) {
  const geo = una('gotaGeo', () => {
    const geo = new THREE.SphereGeometry(0.32, 28, 20), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { const k = y / 0.32; p.setX(i, p.getX(i) * (1 - k * k * 0.75)); p.setZ(i, p.getZ(i) * (1 - k * k * 0.75)); p.setY(i, y * (1 + k * 0.9)); } }
    geo.computeVertexNormals(); return geo;
  });
  // agua: borde brillante (fresnel), un reflejo de ventana y el centro casi transparente
  const mat = una('gotaMat' + sabor.base, () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTinte: { value: new THREE.Color(sabor.base).lerp(new THREE.Color(0xffffff), 0.55) } },
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uTinte; varying vec3 vN; varying vec3 vV;
      void main(){
        vec3 n = normalize(vN); float f = pow(1.0 - max(dot(n, vV), 0.0), 2.2);
        vec3 l1 = normalize(vec3(-0.5, 0.7, 0.6)); vec3 h1 = normalize(l1 + vV);
        float brillo = pow(max(dot(n, h1), 0.0), 90.0) * 1.6;
        float abajo = smoothstep(0.2, 0.9, -n.y) * smoothstep(0.0, 0.6, dot(n, vV)) * 0.35; // luz que atraviesa y se junta abajo
        vec3 col = uTinte * (f * 1.1 + abajo) + vec3(brillo);
        float a = clamp(0.06 + f * 0.85 + brillo + abajo * 0.6, 0.0, 1.0);
        gl_FragColor = vec4(col, a);
      }`,
  }));
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 3;
  const g = new THREE.Group(); g.add(m); return g;
}

// ---------------- entrada ----------------
let cuenta = 0;
export function crearPieza(tipo, sabor, movil) {
  cuenta++;
  if (tipo === 'limon') return limon(movil);
  if (tipo === 'hierbabuena' || tipo === 'hojaMora') return hoja(tipo, movil);
  if (tipo === 'mora') return mora(movil, cuenta);
  if (tipo === 'maracuya') return maracuya(movil, cuenta);
  if (tipo === 'semilla') { if (!cache.has('pepa')) maracuya(movil, 0); return semillaSuelta(cuenta); } // asegura los materiales compartidos
  return gota(sabor);
}

// ---------------- FOTOS (recortadas con herramientas/recortar-ingredientes.py) ----------------
// Lee assets/piezas/<sabor>.json; si no existe, el sabor usa los ingredientes 3D.
export async function cargarPiezas(sabor) {
  let lista;
  try { const r = await fetch(`assets/piezas/${sabor}.json`); if (!r.ok) return null; lista = await r.json(); } catch { return null; }
  const piezas = await Promise.all(lista.map(async p => {
    const img = new Image(); img.src = p.archivo;
    try { await img.decode(); } catch { return null; }
    return { lienzo: img, aspecto: p.ancho / p.alto, area: p.area };
  }));
  const ok = piezas.filter(Boolean);
  return ok.length ? ok : null;
}

export function piezaFoto(foto) {
  const t = new THREE.Texture(foto.lienzo); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(foto.aspecto >= 1 ? 1 : foto.aspecto, foto.aspecto >= 1 ? 1 / foto.aspecto : 1), mat);
  m.renderOrder = 1;
  const g = new THREE.Group(); g.add(m); g.userData.foto = true; return g;
}
