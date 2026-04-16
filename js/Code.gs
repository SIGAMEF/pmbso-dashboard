// ============================================================
// BACKEND GOOGLE APPS SCRIPT - PMBSO 2027-2029 v2
// Despliega: Implementar > Nueva implementación > App Web
// Ejecutar como: Yo | Acceso: Cualquier persona
// ============================================================

const SHEET_ID   = '1UzBt7uXDYp7Y4a8oMPO7ukExxOIx0rFdkuPaGIJSDOE';
const SHEET_NAME = 'PMBSO2027';

const COL = {
  FASECOD:0,UE_NOMBRE:1,TIPO_GOB:2,SECTOR_DGPP:3,
  PLIEGO_DGPP:4,ESPECIALISTA:5,SECTOR:6,
  DEPARTAMENTO:7,PROVINCIA:8,DISTRITO:9,
  AD_HOC:10,FASE_ENCONTRADA:11,ESTADO_FASE:12,CANTIDAD_ITEM:13
};

function doGet(e) {
  const action = (e.parameter.action || 'todo').toLowerCase();
  let result;
  try {
    const rows = getRows();
    if (action === 'todo')    result = getTodo(rows);
    else if (action === 'buscar') result = buscarUE(rows, e.parameter.q || '');
    else result = { error: 'Accion desconocida' };
  } catch(err) {
    result = { error: err.toString() };
  }
  return ContentService
    .createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function getRows() {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
  const data  = sheet.getDataRange().getValues();
  return data.slice(1).filter(r => r[COL.UE_NOMBRE] && r[COL.UE_NOMBRE].toString().trim() !== '');
}

function getTodo(rows) {
  const estadosMap = {}, regionesMap = {}, uesArr = [];
  let totalItems = 0;

  rows.forEach(r => {
    const ue     = s(r[COL.UE_NOMBRE]);
    const estado = s(r[COL.ESTADO_FASE]) || 'Sin registro';
    const sector = s(r[COL.SECTOR]);
    const dep    = s(r[COL.DEPARTAMENTO]).toUpperCase();
    const prov   = s(r[COL.PROVINCIA]).toUpperCase();
    const dist   = s(r[COL.DISTRITO]).toUpperCase();
    const items  = parseInt(r[COL.CANTIDAD_ITEM]) || 0;

    totalItems += items;
    estadosMap[estado] = (estadosMap[estado] || 0) + 1;

    if (!regionesMap[dep]) regionesMap[dep] = { total:0, estados:{}, provincias:{} };
    regionesMap[dep].total++;
    regionesMap[dep].estados[estado] = (regionesMap[dep].estados[estado] || 0) + 1;

    const pm = regionesMap[dep].provincias;
    if (!pm[prov]) pm[prov] = { total:0, estados:{}, distritos:{} };
    pm[prov].total++;
    pm[prov].estados[estado] = (pm[prov].estados[estado] || 0) + 1;

    const dm = pm[prov].distritos;
    if (!dm[dist]) dm[dist] = { total:0, estados:{} };
    dm[dist].total++;
    dm[dist].estados[estado] = (dm[dist].estados[estado] || 0) + 1;

    uesArr.push({ ue, sector, dep, prov, dist, estado, items });
  });

  const total = rows.length;
  const estados = Object.entries(estadosMap).map(([nombre,cantidad]) => ({
    nombre, cantidad, pct: +((cantidad/total*100).toFixed(1))
  })).sort((a,b) => b.cantidad - a.cantidad);

  const regiones = Object.entries(regionesMap).map(([nombre,d]) => ({
    nombre, total: d.total,
    pctCierre: +((( d.estados['Cierre Total']||0)/d.total*100).toFixed(1)),
    estados: d.estados,
    provincias: Object.entries(d.provincias).map(([pnom,pd]) => ({
      nombre:pnom, total:pd.total,
      pctCierre: +((( pd.estados['Cierre Total']||0)/pd.total*100).toFixed(1)),
      estados: pd.estados,
      distritos: Object.entries(pd.distritos).map(([dnom,dd]) => ({
        nombre:dnom, total:dd.total,
        pctCierre: +((( dd.estados['Cierre Total']||0)/dd.total*100).toFixed(1)),
        estados: dd.estados
      })).sort((a,b)=>a.nombre.localeCompare(b.nombre))
    })).sort((a,b)=>a.nombre.localeCompare(b.nombre))
  })).sort((a,b)=>a.nombre.localeCompare(b.nombre));

  return { total, totalItems, estados, regiones, ues: uesArr };
}

function buscarUE(rows, q) {
  if (!q || q.trim().length < 2) return [];
  const qu = q.trim().toUpperCase();
  return rows.filter(r => s(r[COL.UE_NOMBRE]).toUpperCase().includes(qu)).slice(0,100)
    .map(r => ({
      ue:s(r[COL.UE_NOMBRE]), sector:s(r[COL.SECTOR]),
      dep:s(r[COL.DEPARTAMENTO]), prov:s(r[COL.PROVINCIA]),
      dist:s(r[COL.DISTRITO]), estado:s(r[COL.ESTADO_FASE])||'Sin registro',
      items:parseInt(r[COL.CANTIDAD_ITEM])||0
    }));
}

function s(v){ return (v===null||v===undefined)?'':v.toString().trim(); }
