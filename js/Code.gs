// ============================================================
// BACKEND GOOGLE APPS SCRIPT - PMBSO 2027-2029
// Despliega como Web App: Ejecutar como "Yo", Acceso "Cualquiera"
// Columnas según hoja PMBSO-FASE1 (índice base 0):
// A=0 FASE | B=1 COD_UE | C=2 NOMBRE_UE | D=3 TIPO_GOB
// E=4 SECTOR_DGPP | F=5 PLIEGO_DGPP | G=6 ESPECIALISTA
// H=7 SECTOR | I=8 DEPARTAMENTO | J=9 PROVINCIA | K=10 DISTRITO
// L=11 AD_HOC | M=12 FASE_ENCONTRADA | N=13 ESTADO_FASE | O=14 CANTIDAD_ITEM
// ============================================================

const SHEET_ID = '1UzBt7uXDYp7Y4a8oMPO7ukExxOIx0rFdkuPaGIJSDOE';
const SHEET_NAME = 'PMBSO2027';

// Mapeo de columnas (índice base 0) — verificado con captura de pantalla
const COL = {
  FASE:          0,   // A - FASE
  COD_UE:        1,   // B - COD UE
  UE_NOMBRE:     2,   // C - NOMBRE DE UE
  TIPO_GOB:      3,   // D - TIPO GOB
  SECTOR_DGPP:   4,   // E - SECTOR (DGPP)
  PLIEGO_DGPP:   5,   // F - PLIEGO (DGPP)
  ESPECIALISTA:  6,   // G - ALISTA ASIGNADA
  SECTOR:        7,   // H - Sector
  DEPARTAMENTO:  8,   // I - Departamento
  PROVINCIA:     9,   // J - Provincia
  DISTRITO:      10,  // K - Distrito
  AD_HOC:        11,  // L - AD HOC (*)
  FASE_ENCONTRADA: 12,// M - FASE ENCONTRADA
  ESTADO_FASE:   13,  // N - ESTADO_FASE ← columna clave para las barras
  CANTIDAD_ITEM: 14   // O - CANTIDAD_ITEM
};

function doGet(e) {
  // CORS headers
  const output = ContentService.createTextOutput();
  output.setMimeType(ContentService.MimeType.JSON);

  const action = e.parameter.action || 'resumen';
  let result;

  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) throw new Error('Hoja no encontrada: ' + SHEET_NAME);

    // Leer solo el rango necesario para mayor velocidad
    const lastRow = sheet.getLastRow();
    const lastCol = Math.max(15, sheet.getLastColumn());
    const data = sheet.getRange(1, 1, lastRow, lastCol).getValues();
    const rows = data.slice(1).filter(r =>
      r[COL.UE_NOMBRE] && r[COL.UE_NOMBRE].toString().trim() !== ''
    );

    switch (action) {
      case 'resumen':   result = getResumen(rows);   break;
      case 'regiones':  result = getRegiones(rows);  break;
      case 'provincias':result = getProvincias(rows, e.parameter.region); break;
      case 'distritos': result = getDistritos(rows, e.parameter.region, e.parameter.provincia); break;
      case 'detalle':   result = getDetalle(rows, e.parameter); break;
      case 'buscar':    result = buscarUE(rows, e.parameter.q); break;
      default:          result = { error: 'Acción no reconocida: ' + action };
    }
  } catch (err) {
    result = { error: err.toString() };
  }

  output.setContent(JSON.stringify(result));
  return output;
}

// ── NORMALIZAR ESTADO ────────────────────────────────────────
function normalizarEstado(val) {
  if (!val) return 'Sin registro';
  const s = val.toString().trim();
  if (!s || s === '') return 'Sin registro';
  return s;
}

// ── RESUMEN GENERAL ──────────────────────────────────────────
function getResumen(rows) {
  const estados = {};
  const sectores = {};
  const totalUE = rows.length;
  let totalItems = 0;

  rows.forEach(r => {
    const estado = normalizarEstado(r[COL.ESTADO_FASE]);
    const sector = (r[COL.SECTOR] || 'Sin sector').toString().trim() || 'Sin sector';
    const items  = parseInt(r[COL.CANTIDAD_ITEM]) || 0;

    estados[estado] = (estados[estado] || 0) + 1;
    sectores[sector] = (sectores[sector] || 0) + 1;
    totalItems += items;
  });

  const estadosArr = Object.entries(estados).map(([nombre, cantidad]) => ({
    nombre,
    cantidad,
    porcentaje: parseFloat(((cantidad / totalUE) * 100).toFixed(1))
  })).sort((a, b) => {
    const order = ['Cierre Total','Cierre Fase','Cierre Parcial','Abierto','Sin registro'];
    return (order.indexOf(a.nombre) - order.indexOf(b.nombre)) || b.cantidad - a.cantidad;
  });

  return {
    totalUE,
    totalItems,
    estados: estadosArr,
    sectores: Object.entries(sectores)
      .map(([nombre, cantidad]) => ({ nombre, cantidad }))
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 10)
  };
}

// ── REGIONES ─────────────────────────────────────────────────
function getRegiones(rows) {
  const regiones = {};

  rows.forEach(r => {
    const dep = (r[COL.DEPARTAMENTO] || 'SIN REGIÓN').toString().trim().toUpperCase();
    const estado = normalizarEstado(r[COL.ESTADO_FASE]);
    if (!regiones[dep]) regiones[dep] = { total: 0, estados: {} };
    regiones[dep].total++;
    regiones[dep].estados[estado] = (regiones[dep].estados[estado] || 0) + 1;
  });

  return Object.entries(regiones).map(([nombre, d]) => ({
    nombre,
    total: d.total,
    estados: d.estados,
    cierreTotal: d.estados['Cierre Total'] || 0,
    porcentajeCierre: parseFloat((((d.estados['Cierre Total'] || 0) / d.total) * 100).toFixed(1))
  })).sort((a, b) => a.nombre.localeCompare(b.nombre));
}

// ── PROVINCIAS ───────────────────────────────────────────────
function getProvincias(rows, region) {
  const regionUpper = (region || '').toString().trim().toUpperCase();
  const filtradas = rows.filter(r =>
    (r[COL.DEPARTAMENTO] || '').toString().trim().toUpperCase() === regionUpper
  );
  const provincias = {};

  filtradas.forEach(r => {
    const prov = (r[COL.PROVINCIA] || 'SIN PROVINCIA').toString().trim().toUpperCase();
    const estado = normalizarEstado(r[COL.ESTADO_FASE]);
    if (!provincias[prov]) provincias[prov] = { total: 0, estados: {} };
    provincias[prov].total++;
    provincias[prov].estados[estado] = (provincias[prov].estados[estado] || 0) + 1;
  });

  return Object.entries(provincias).map(([nombre, d]) => ({
    nombre,
    total: d.total,
    estados: d.estados,
    porcentajeCierre: parseFloat((((d.estados['Cierre Total'] || 0) / d.total) * 100).toFixed(1))
  })).sort((a, b) => a.nombre.localeCompare(b.nombre));
}

// ── DISTRITOS ────────────────────────────────────────────────
function getDistritos(rows, region, provincia) {
  const regionUpper   = (region || '').toString().trim().toUpperCase();
  const provUpper     = (provincia || '').toString().trim().toUpperCase();

  const filtradas = rows.filter(r =>
    (r[COL.DEPARTAMENTO] || '').toString().trim().toUpperCase() === regionUpper &&
    (r[COL.PROVINCIA]    || '').toString().trim().toUpperCase() === provUpper
  );
  const distritos = {};

  filtradas.forEach(r => {
    const dist = (r[COL.DISTRITO] || 'SIN DISTRITO').toString().trim().toUpperCase();
    const estado = normalizarEstado(r[COL.ESTADO_FASE]);
    if (!distritos[dist]) distritos[dist] = { total: 0, estados: {} };
    distritos[dist].total++;
    distritos[dist].estados[estado] = (distritos[dist].estados[estado] || 0) + 1;
  });

  return Object.entries(distritos).map(([nombre, d]) => ({
    nombre,
    total: d.total,
    estados: d.estados,
    porcentajeCierre: parseFloat((((d.estados['Cierre Total'] || 0) / d.total) * 100).toFixed(1))
  })).sort((a, b) => a.nombre.localeCompare(b.nombre));
}

// ── DETALLE UEs ──────────────────────────────────────────────
function getDetalle(rows, params) {
  let filtradas = rows;

  if (params.region)
    filtradas = filtradas.filter(r =>
      (r[COL.DEPARTAMENTO] || '').toString().trim().toUpperCase() === params.region.toUpperCase());
  if (params.provincia)
    filtradas = filtradas.filter(r =>
      (r[COL.PROVINCIA] || '').toString().trim().toUpperCase() === params.provincia.toUpperCase());
  if (params.distrito)
    filtradas = filtradas.filter(r =>
      (r[COL.DISTRITO] || '').toString().trim().toUpperCase() === params.distrito.toUpperCase());
  if (params.estado)
    filtradas = filtradas.filter(r =>
      normalizarEstado(r[COL.ESTADO_FASE]) === params.estado);
  if (params.sector)
    filtradas = filtradas.filter(r =>
      (r[COL.SECTOR] || '').toString().trim().toUpperCase() === params.sector.toUpperCase());

  // Limitar a 500 registros para performance
  return filtradas.slice(0, 500).map(r => ({
    codUE:        (r[COL.COD_UE]        || '').toString().trim(),
    ue:           (r[COL.UE_NOMBRE]     || '').toString().trim(),
    tipoGob:      (r[COL.TIPO_GOB]      || '').toString().trim(),
    sectorDgpp:   (r[COL.SECTOR_DGPP]   || '').toString().trim(),
    especialista: (r[COL.ESPECIALISTA]  || '').toString().trim(),
    sector:       (r[COL.SECTOR]        || '').toString().trim(),
    departamento: (r[COL.DEPARTAMENTO]  || '').toString().trim(),
    provincia:    (r[COL.PROVINCIA]     || '').toString().trim(),
    distrito:     (r[COL.DISTRITO]      || '').toString().trim(),
    adHoc:        (r[COL.AD_HOC]        || '').toString().trim(),
    faseEncontrada:(r[COL.FASE_ENCONTRADA]||'').toString().trim(),
    estado:       normalizarEstado(r[COL.ESTADO_FASE]),
    items:        parseInt(r[COL.CANTIDAD_ITEM]) || 0
  }));
}

// ── BUSCAR UE ────────────────────────────────────────────────
function buscarUE(rows, query) {
  if (!query || query.trim() === '') return [];
  const q = query.trim().toUpperCase();

  return rows
    .filter(r => (r[COL.UE_NOMBRE] || '').toString().toUpperCase().includes(q))
    .slice(0, 50)
    .map(r => ({
      codUE:        (r[COL.COD_UE]       || '').toString().trim(),
      ue:           (r[COL.UE_NOMBRE]    || '').toString().trim(),
      sector:       (r[COL.SECTOR]       || '').toString().trim(),
      departamento: (r[COL.DEPARTAMENTO] || '').toString().trim(),
      provincia:    (r[COL.PROVINCIA]    || '').toString().trim(),
      distrito:     (r[COL.DISTRITO]     || '').toString().trim(),
      estado:       normalizarEstado(r[COL.ESTADO_FASE]),
      items:        parseInt(r[COL.CANTIDAD_ITEM]) || 0
    }));
}
