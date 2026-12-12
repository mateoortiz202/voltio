// La lata 3D de Voltio: modelo (cuerpo, cuello, anillo, tapa, pestaña y fondo),
// material metálico con la etiqueta envolvente, carga tipo batería, cambio de
// piel con destello, ingredientes en órbita y salpicadura aditiva.
import * as THREE from 'three';
import { CUERPO } from './texturas.js';
import { crearPieza, cargarPiezas, piezaFoto } from './ingredientes3d.js';

const R = CUERPO.radio, Y0 = -CUERPO.alto / 2, Y1 = CUERPO.alto / 2;
export const ALTO_LATA = 1.4;          // de -0,70 a 0,70
export const ANCHO_LATA = R * 2;

// Perfil del cuello y la tapa (r, y), de la etiqueta hacia el centro de la tapa
const PERFIL_ARRIBA = [
  [R, Y1], [R * 0.995, Y1 + 0.02], [R * 0.95, Y1 + 0.055], [R * 0.875, Y1 + 0.09], [R * 0.83, Y1 + 0.115], [R * 0.818, Y1 + 0.128],
  [R * 0.83, Y1 + 0.137], [R * 0.826, Y1 + 0.147], [R * 0.8, Y1 + 0.15], [R * 0.775, Y1 + 0.145], // anillo (borde enrollado)
  [R * 0.765, Y1 + 0.125], [R * 0.74, Y1 + 0.12], [R * 0.66, Y1 + 0.12], [R * 0.64, Y1 + 0.115], [R * 0.62, Y1 + 0.12], [0.0001, Y1 + 0.12],
];
const PERFIL_ABAJO = [
  [0.0001, Y0 - 0.06], [R * 0.45, Y0 - 0.065], [R * 0.66, Y0 - 0.1], [R * 0.72, Y0 - 0.15], [R * 0.76, Y0 - 0.152],
  [R * 0.8, Y0 - 0.14], [R * 0.875, Y0 - 0.105], [R * 0.95, Y0 - 0.06], [R * 0.995, Y0 - 0.02], [R, Y0],
];
export const SILUETA = [...PERFIL_ABAJO, ...PERFIL_ARRIBA.slice(1, 10)]; // del centro del fondo hacia afuera y luego arriba
export const Y_TAPA = Y1 + 0.15;

export function crearEscena(canvas, { movil = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('sin contexto');
  const dpr = Math.min(window.devicePixelRatio || 1, movil ? 1.5 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(22, 1, 0.1, 100);
  camara.position.set(0, 0, 14);

  // Entorno: un cuarto oscuro con paneles de luz (reflejos del metal)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const cuarto = new THREE.Scene();
  cuarto.add(new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshBasicMaterial({ color: 0x0c0c0d, side: THREE.BackSide })));
  const panel = (w, h, x, y, z, k, col = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); cuarto.add(m);
  };
  panel(5, 1.2, 0, 5.5, 1, 5);          // caja de luz arriba
  panel(0.8, 7, -5.5, 0, 2, 7);          // tira izquierda
  panel(0.6, 7, 5.5, 0.5, -1, 9, 0xfff2dd); // tira derecha cálida
  panel(3, 2, 0, -1, 5.8, 1.4);          // relleno frontal
  panel(6, 1, 0, -5.5, 0, 0.6);          // piso
  escena.environment = pmrem.fromScene(cuarto, 0.03).texture;

  const clave = new THREE.DirectionalLight(0xffffff, 1.6); clave.position.set(-3, 4, 6); escena.add(clave);
  const contra = new THREE.DirectionalLight(0xffd400, 3.2); contra.position.set(4, 2, -5); escena.add(contra);
  escena.add(new THREE.AmbientLight(0xffffff, 0.15));

  // Uniformes compartidos por todas las piezas de la lata
  const U = {
    uNivel: { value: 5 }, uBarrido: { value: -5 }, uMezcla: { value: -0.4 }, uDestello: { value: 0 },
    uColorDest: { value: new THREE.Color(1, 1, 1) }, uColorCarga: { value: new THREE.Color(1, 0.85, 0) },
    uMapA: { value: null }, uMapB: { value: null },
  };
  const parchar = (mat, { etiqueta = false, yBase = 0, yEsc = 1 } = {}) => {
    mat.customProgramCacheKey = () => 'lata' + (etiqueta ? 'E' : 'M');
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U, { uYBase: { value: yBase }, uYEsc: { value: yEsc } });
      sh.vertexShader = 'uniform float uYBase; uniform float uYEsc; varying float vLy;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLy = uYBase + position.y * uYEsc;');
      let fs = 'uniform float uNivel; uniform float uBarrido; uniform float uMezcla; uniform float uDestello; uniform vec3 uColorDest; uniform vec3 uColorCarga; uniform sampler2D uMapA; uniform sampler2D uMapB; varying float vLy;\n' + sh.fragmentShader;
      fs = fs.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (vLy > uNivel) discard;');
      if (etiqueta) fs = fs.replace('#include <map_fragment>', `
        float fW = vMapUv.y + 0.06 * sin(vMapUv.x * 12.566);
        float qW = smoothstep(uMezcla - 0.012, uMezcla + 0.012, fW);
        vec4 sampledDiffuseColor = mix(texture2D(uMapB, vMapUv), texture2D(uMapA, vMapUv), qW);
        diffuseColor *= sampledDiffuseColor;`);
      fs = fs.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += uColorCarga * exp(-abs(vLy - uNivel) * 55.0) * 3.0;
        totalEmissiveRadiance += uColorCarga * step(vLy, uNivel) * smoothstep(0.25, 0.0, uNivel - vLy) * 0.35 * step(uNivel, 0.8);
        totalEmissiveRadiance += uColorCarga * exp(-abs(vLy - uBarrido) * 35.0) * 1.4;
        ${etiqueta ? 'float fD = fW;' : 'float fD = (vLy + 0.55) / 1.1;'}
        totalEmissiveRadiance += uColorDest * exp(-abs(fD - uMezcla) * 26.0) * uDestello * 2.6;`);
      sh.fragmentShader = fs;
    };
    return mat;
  };

  // ---- modelo ----
  const lata = new THREE.Group();
  const aluminio = parchar(new THREE.MeshStandardMaterial({ color: 0xd7d9de, metalness: 1, roughness: 0.26, side: THREE.DoubleSide }));
  const aluminioOscuro = parchar(new THREE.MeshStandardMaterial({ color: 0xa9adb4, metalness: 1, roughness: 0.36, side: THREE.DoubleSide }));
  const texVacia = new THREE.DataTexture(new Uint8Array([40, 40, 40, 255]), 1, 1); texVacia.needsUpdate = true;
  const etiquetaMat = parchar(new THREE.MeshPhysicalMaterial({ map: texVacia, metalness: 0.45, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 0.9 }), { etiqueta: true });
  U.uMapA.value = texVacia; U.uMapB.value = texVacia;

  const seg = movil ? 48 : 72;
  const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(R, R, CUERPO.alto, seg, 1, true), etiquetaMat);
  cuerpo.rotation.y = Math.PI; // u = 0,5 (frente de la etiqueta) mira a la cámara
  lata.add(cuerpo);
  const torno = pts => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const arriba = new THREE.Mesh(torno(PERFIL_ARRIBA), aluminio); lata.add(arriba);
  const abajo = new THREE.Mesh(torno(PERFIL_ABAJO), aluminioOscuro); lata.add(abajo);
  // pestaña con su agujero y el remache
  const f = new THREE.Shape(); const pw = R * 0.34, ph = R * 0.62;
  f.moveTo(-pw, -ph * 0.2); f.quadraticCurveTo(-pw, ph, 0, ph); f.quadraticCurveTo(pw, ph, pw, -ph * 0.2); f.quadraticCurveTo(pw, -ph * 0.75, 0, -ph * 0.78); f.quadraticCurveTo(-pw, -ph * 0.75, -pw, -ph * 0.2);
  const hueco = new THREE.Path(); hueco.absellipse(0, ph * 0.35, pw * 0.55, ph * 0.38, 0, Math.PI * 2); f.holes.push(hueco);
  const pestana = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.003, bevelSegments: 1, curveSegments: 18 }),
    parchar(new THREE.MeshStandardMaterial({ color: 0xc8ccd3, metalness: 1, roughness: 0.22 }), { yBase: Y1 + 0.13, yEsc: 0 }));
  pestana.rotation.x = -Math.PI / 2; pestana.position.set(0, Y1 + 0.123, R * 0.12); lata.add(pestana);
  const remache = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.06, R * 0.07, 0.012, 16), parchar(new THREE.MeshStandardMaterial({ color: 0xbfc3ca, metalness: 1, roughness: 0.3 })));
  remache.position.set(0, Y1 + 0.126, 0); lata.add(remache);
  // marca de apertura (lengüeta grabada)
  const boca = new THREE.Shape(); boca.absellipse(0, 0, R * 0.26, R * 0.34, 0, Math.PI * 2);
  const marca = new THREE.Mesh(new THREE.ShapeGeometry(boca, 24), parchar(new THREE.MeshStandardMaterial({ color: 0x8f949c, metalness: 1, roughness: 0.45 }), { yBase: Y1 + 0.12, yEsc: 0 }));
  marca.rotation.x = -Math.PI / 2; marca.position.set(0, Y1 + 0.1215, -R * 0.42); lata.add(marca);

  const raiz = new THREE.Group(); raiz.add(lata); escena.add(raiz);

  // ---- ingredientes en órbita ----
  const orbitas = new THREE.Group(); escena.add(orbitas);
  const grupos = []; // por sabor
  // fotos reales de ingredientes ya recortadas (assets/piezas/<sabor>.json); si llegan, rehacen la órbita
  const fotosSabor = [], saboresVistos = [];
  ['rayo', 'trueno', 'brisa'].forEach((nombre, i) => cargarPiezas(nombre).then(f => {
    if (!f) return; fotosSabor[i] = f;
    if (grupos[i]) { const viejo = grupos[i]; orbitas.remove(viejo.g); grupos[i] = null; const nuevo = prepararOrbita(i, saboresVistos[i]); nuevo.f = viejo.f; }
  }));
  function prepararOrbita(i, sabor) {
    saboresVistos[i] = sabor;
    if (grupos[i]) return grupos[i];
    const g = new THREE.Group(); const items = []; const cuantos = movil ? 9 : 16;
    const fotos = fotosSabor[i]; let nf = 0;
    for (let k = 0; k < cuantos; k++) {
      const tipo = sabor.piezas[k % sabor.piezas.length];
      const m = fotos && tipo !== 'gota' ? piezaFoto(fotos[nf++ % fotos.length]) : crearPieza(tipo, sabor, movil);
      const foto = m.userData.foto ? fotos[(nf - 1) % fotos.length] : null;
      const tam = foto ? 0.17 + 0.17 * Math.sqrt(foto.area / fotos[0].area) : tipo === 'semilla' || tipo === 'gota' ? 0.13 + Math.random() * 0.06 : tipo === 'limon' || tipo === 'maracuya' ? 0.26 + Math.random() * 0.08 : 0.24 + Math.random() * 0.1;
      items.push({ m, tam, ang: (k / cuantos) * Math.PI * 2 + Math.random() * 0.3, rad: 0.62 + (k % 3) * 0.16 + Math.random() * 0.08,
        y: -0.55 + ((k * 0.618) % 1) * 1.1, vel: (0.12 + Math.random() * 0.1) * (k % 2 ? 1 : 0.8), fase: Math.random() * 6.28,
        giro: new THREE.Vector3(Math.random(), Math.random(), Math.random()).normalize(), vg: 0.3 + Math.random() * 0.7 });
      g.add(m);
    }
    grupos[i] = { g, items, f: 0 }; orbitas.add(g);
    return grupos[i];
  }

  // ---- salpicadura aditiva ----
  // suma luz sin tocar el alfa del lienzo (si no, el negro de la imagen oscurece la página de atrás)
  const salpMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0, blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const salp = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), salpMat); salp.renderOrder = -1; escena.add(salp);
  let salpT = 9;

  // ---- API ----
  let ancho = 1, alto = 1, upp = 1; // unidades por píxel en z = 0
  function medir(w, h) {
    ancho = w; alto = h; renderer.setSize(w, h, false);
    camara.aspect = w / h; camara.updateProjectionMatrix();
    upp = 2 * camara.position.z * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)) / h;
  }
  const texDe = canvas => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.wrapS = THREE.RepeatWrapping; return t; };

  let saborActivo = -1;
  const v = new THREE.Vector3();
  return {
    renderer, medir, texDe,
    uniformes: U,
    ponerEtiqueta(tex) { U.uMapA.value = tex; U.uMapB.value = tex; U.uMezcla.value = -0.4; etiquetaMat.map = tex; etiquetaMat.needsUpdate = true; },
    // empieza el cambio de piel: A (actual) -> B (nueva)
    cambiarPiel(texNueva, colorDest) { U.uMapB.value = texNueva; U.uColorDest.value.set(colorDest); },
    terminarPiel() { U.uMapA.value = U.uMapB.value; U.uMezcla.value = -0.4; U.uDestello.value = 0; },
    colorSabor(hex) { contra.color.set(hex); U.uColorCarga.value.set(hex); },
    texSalpicadura(tex) { salpMat.map = tex; salpMat.needsUpdate = true; },
    salpicar() { salpT = 0; },
    prepararOrbita, set sabor(i) { saborActivo = i; },
    // estado: { x, y (px centro), h (px alto), rotY, rotX, rotZ, orbita (0..1) }
    dibujar(e, dt, t) {
      const s = (e.h * upp) / ALTO_LATA;
      raiz.position.set((e.x - ancho / 2) * upp, -(e.y - alto / 2) * upp, 0);
      raiz.scale.setScalar(s);
      raiz.rotation.set(e.rotX, 0, e.rotZ); lata.rotation.y = e.rotY;
      // órbitas (no giran con el arrastre)
      orbitas.position.copy(raiz.position); orbitas.rotation.set(0.18, 0, e.rotZ * 0.3);
      const limite = (ancho * 0.47 * upp) / s; // que no se salgan de la pantalla
      grupos.forEach((gr, i) => {
        if (!gr) return;
        const meta = i === saborActivo ? e.orbita : 0;
        gr.f += (meta - gr.f) * Math.min(1, dt * (meta > gr.f ? 1.6 : 3.2));
        gr.g.visible = gr.f > 0.01;
        if (!gr.g.visible) return;
        gr.items.forEach(it => {
          it.ang += it.vel * dt * (0.6 + e.orbitaVel);
          const rad = Math.min(it.rad, limite) * (0.5 + 0.5 * gr.f) * s + (1 - gr.f) * 0.6 * s;
          it.m.position.set(Math.cos(it.ang) * rad, (it.y + Math.sin(it.ang * 2 + it.fase) * 0.06) * s, Math.sin(it.ang) * rad);
          it.m.scale.setScalar(it.tam * s * Math.min(1, gr.f * 1.3));
          if (it.m.userData.foto) it.m.rotation.set(Math.sin(t * it.vg * 0.7 + it.fase) * 0.25, Math.sin(t * it.vg * 0.5 + it.fase * 2) * 0.35, it.fase + t * (it.vg - 0.65) * 0.5);
          else if (it.m.userData.frente) it.m.rotation.set(Math.sin(t * it.vg * 0.8 + it.fase) * 0.45, Math.sin(t * it.vg * 0.6 + it.fase * 2) * 0.8, Math.sin(t * 0.5 + it.fase) * 0.3);
          else it.m.rotateOnAxis(it.giro, it.vg * dt);
        });
      });
      // salpicadura
      salpT += dt;
      const k = Math.min(1, salpT / 1.1);
      salpMat.opacity = salpT < 1.1 ? Math.sin(k * Math.PI) * 0.9 : 0;
      salp.visible = salpMat.opacity > 0.01 && !!salpMat.map;
      salp.position.set(raiz.position.x, raiz.position.y - 0.32 * s, -0.5 * s);
      salp.scale.setScalar(s * (1.1 + k * 1.2));
      renderer.render(escena, camara);
    },
    // silueta proyectada a pantalla (para el croquis eléctrico)
    silueta() {
      raiz.updateMatrixWorld(true);
      const lado = sg => SILUETA.map(([r, y]) => { v.set(sg * r, y, 0); lata.localToWorld(v); v.project(camara); return [(v.x + 1) / 2 * ancho, (1 - v.y) / 2 * alto]; });
      const tapa = []; const rTapa = R * 0.8;
      for (let k = 0; k <= 40; k++) { const a = (k / 40) * Math.PI * 2; v.set(Math.cos(a) * rTapa, Y_TAPA, Math.sin(a) * rTapa); lata.localToWorld(v); v.project(camara); tapa.push([(v.x + 1) / 2 * ancho, (1 - v.y) / 2 * alto]); }
      return { izq: lado(-1), der: lado(1), tapa };
    },
  };
}
