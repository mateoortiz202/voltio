// Datos de Voltio (marca ficticia). Los valores nutricionales son de ejemplo.
export const SABORES = [
  {
    id: 'rayo', nombre: 'Rayo', fruta: 'maracuyá',
    base: '#FFD400',            // color del sabor (marca)
    acento: '#F8D645',          // texto de acento sobre negro (tomado de la etiqueta real)
    botonFondo: '#F8D645', botonTinta: '#14110A',
    secundario: '#E6B036',
    velo: 0.3,                  // oscurecer el fondo para leer encima
    tintaEtiqueta: '#14110A',   // letras grandes sobre la franja
    franja: '#14110A', letraFranja: '#F8D645',
    cielo: ['#0d0a05', '#2a2008', '#5c4a10'],
    descripcion: 'Maracuyá ácido con un fondo dulce. La más fresca recién sacada de la nevera.',
    ingredientes: 'Agua carbonatada, azúcar, pulpa de maracuyá (6 %), ácido cítrico, taurina, cafeína, vitaminas B3, B6 y B12, color natural de cúrcuma.',
    piezas: ['maracuya', 'maracuya', 'semilla', 'semilla', 'semilla', 'gota', 'gota'],
  },
  {
    id: 'trueno', nombre: 'Trueno', fruta: 'mora',
    base: '#4B1D6E',
    acento: '#DC86CF',
    botonFondo: '#DC86CF', botonTinta: '#1A0B1F',
    secundario: '#D352AA',
    velo: 0.45,                 // los relámpagos violetas quedan detrás de "mora"
    tintaEtiqueta: '#F6F0FF',
    franja: '#140819', letraFranja: '#E79BDB',
    cielo: ['#07040a', '#1c0b2a', '#4B1D6E'],
    descripcion: 'Mora de Castilla, la de los jugos de la casa. Más espesa y menos dulce.',
    ingredientes: 'Agua carbonatada, azúcar, pulpa de mora de Castilla (6 %), ácido cítrico, taurina, cafeína, vitaminas B3, B6 y B12, color natural de zanahoria morada.',
    piezas: ['mora', 'mora', 'mora', 'hojaMora', 'hojaMora', 'gota', 'gota'],
  },
  {
    id: 'brisa', nombre: 'Brisa', fruta: 'limón y hierbabuena',
    base: '#3DDC97',
    acento: '#5ECD87',
    botonFondo: '#4DCD8F', botonTinta: '#0A1A12',
    secundario: '#F2FFF8',
    velo: 0.62,                 // el fondo de Brisa es claro (amanecer)
    tintaEtiqueta: '#0A1A12',
    franja: '#07140D', letraFranja: '#5ECD87',
    cielo: ['#040a07', '#0e2a1e', '#2c6b52'],
    descripcion: 'Limón Tahití con hierbabuena. Sabe a limonada de finca, con gas.',
    ingredientes: 'Agua carbonatada, azúcar, jugo de limón Tahití (5 %), extracto de hierbabuena, ácido cítrico, taurina, cafeína, vitaminas B3, B6 y B12.',
    piezas: ['limon', 'limon', 'hierbabuena', 'hierbabuena', 'hierbabuena', 'gota', 'gota'],
  },
];

// Lecturas del medidor (por lata de 250 ml, valores de ejemplo)
export const LECTURAS = [
  { umbral: 0.12, nombre: 'Cafeína', valor: '80 mg', nota: 'valor típico de una lata de 250 ml' },
  { umbral: 0.28, nombre: 'Azúcares', valor: '26 g', nota: '' },
  { umbral: 0.42, nombre: 'Energía', valor: '110 kcal', nota: '' },
  { umbral: 0.56, nombre: 'Taurina', valor: '1000 mg', nota: '' },
  { umbral: 0.70, nombre: 'Vitaminas', valor: 'B3 · B6 · B12', nota: '' },
];

// Nombres exactos de los archivos que el usuario puede poner en assets/
// Se prueba en orden: WebP optimizado, original, y si no hay nada, provisional por código.
export const ASSETS = {
  etiqueta: id => [`assets/etiqueta-${id}.webp`, `assets/etiqueta-${id}.png`],
  fondo: id => [`assets/fondo-${id}.webp`, `assets/fondo-${id}.jpg`],
  salpicadura: ['assets/salpicadura-1.webp', 'assets/salpicadura-1.png'],
};
