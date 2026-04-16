/* app.js — PMBSO 2027-2029 | Lógica principal rediseñada */

const ESTADOS_CFG = {
  'Cierre Total':   { emoji:'🏆', clase:'ct',  badge:'b-ct',  color:'#27ae60', desc:'Completo' },
  'Cierre Fase':    { emoji:'✅', clase:'cf',  badge:'b-cf',  color:'#2d7dd2', desc:'Fase cerrada' },
  'Cierre Parcial': { emoji:'⏳', clase:'cp',  badge:'b-cp',  color:'#f39c12', desc:'Parcial' },
  'Abierto':        { emoji:'🔓', clase:'ab',  badge:'b-ab',  color:'#e67e22', desc:'En proceso' },
  'Sin registro':   { emoji:'❌', clase:'sr',  badge:'b-sr',  color:'#95a5a6', desc:'Sin info' },
};
const E_ORDER = ['Cierre Total','Cierre Fase','Cierre Parcial','Abierto','Sin registro'];

const APP = {
  vista: 'resumen',
  geo: { region:null, provincia:null, distrito:null },
  filtroEstado: null,
  pagina: 1,
  perPag: 25,
  dataTabla: [],
  resumenData: null,
  regionesData: [],
  provinciasCache: {},
  distritosCache: {},
  searchTimer: null,
};

/* ── Helpers ──────────────────────────────────────────────── */
const $ = (s, c=document) => c.querySelector(s);
const $$= (s, c=document) => [...c.querySelectorAll(s)];
const fmt = n => (n != null ? (+n).toLocaleString('es-PE') : '—');

function showLoad(msg='Cargando...') {
  const o = $('#loading-overlay');
  const p = $('#loading-msg');
  if(p) p.textContent = msg;
  o?.classList.add('show');
}
function hideLoad() { $('#loading-overlay')?.classList.remove('show'); }

function badge(estado) {
  const c = ESTADOS_CFG[estado] || ESTADOS_CFG['Sin registro'];
  return `<span class="eb ${c.badge}">${c.emoji} ${estado}</span>`;
}

function errEl(msg) {
  const d = document.createElement('div');
  d.className = 'err-box';
  d.innerHTML = `⚠️ ${msg}`;
  return d;
}

/* ── Navegación ───────────────────────────────────────────── */
function initNav() {
  $$('.nav-btn').forEach(b =>
    b.addEventListener('click', () => setVista(b.dataset.vista))
  );
}

function setVista(v) {
  APP.vista = v;
  $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.vista === v));
  $$('.vista').forEach(el => el.classList.toggle('active', el.id === 'vista-'+v));
  if (v==='resumen' && !APP.resumenData) cargarResumen();
  if (v==='mapa') initMapa();
  if (v==='busqueda') focusBusqueda();
}

/* ── COMBO FILTROS (dropdowns estilo ONPE) ────────────────── */
function initCombos() {
  const regionSel   = $('#combo-region');
  const provinciaSel= $('#combo-provincia');
  const distritoSel = $('#combo-distrito');
  const btnLimpiar  = $('#combo-limpiar');
  if (!regionSel) return;

  // Poblar regiones cuando estén disponibles
  function fillRegiones(data) {
    regionSel.innerHTML = '<option value="">🇵🇪 Todas las Regiones</option>';
    data.sort((a,b)=>a.nombre.localeCompare(b.nombre)).forEach(r => {
      const o = document.createElement('option');
      o.value = r.nombre; o.textContent = r.nombre;
      regionSel.appendChild(o);
    });
  }

  if (APP.regionesData.length) fillRegiones(APP.regionesData);
  document.addEventListener('regionesLoaded', e => fillRegiones(e.detail));

  regionSel.addEventListener('change', async () => {
    const reg = regionSel.value;
    APP.geo.region   = reg || null;
    APP.geo.provincia= null;
    APP.geo.distrito = null;
    provinciaSel.innerHTML = '<option value="">Todas las Provincias</option>';
    distritoSel.innerHTML  = '<option value="">Todos los Distritos</option>';
    provinciaSel.disabled  = !reg;
    distritoSel.disabled   = true;
    actualizarDashboard();

    if (reg) {
      provinciaSel.disabled = false;
      if (!APP.provinciasCache[reg]) {
        try {
          const d = await DATA.getProvincias(reg);
          APP.provinciasCache[reg] = d;
        } catch(_) {}
      }
      const provs = APP.provinciasCache[reg] || [];
      provs.forEach(p => {
        const o = document.createElement('option');
        o.value = p.nombre; o.textContent = p.nombre + ` (${p.total})`;
        provinciaSel.appendChild(o);
      });
    }
  });

  provinciaSel.addEventListener('change', async () => {
    const prov = provinciaSel.value;
    APP.geo.provincia= prov || null;
    APP.geo.distrito = null;
    distritoSel.innerHTML = '<option value="">Todos los Distritos</option>';
    distritoSel.disabled  = !prov;
    actualizarDashboard();

    if (prov && APP.geo.region) {
      distritoSel.disabled = false;
      const k = APP.geo.region + '|' + prov;
      if (!APP.distritosCache[k]) {
        try {
          const d = await DATA.getDistritos(APP.geo.region, prov);
          APP.distritosCache[k] = d;
        } catch(_) {}
      }
      const dists = APP.distritosCache[k] || [];
      dists.forEach(d => {
        const o = document.createElement('option');
        o.value = d.nombre; o.textContent = d.nombre + ` (${d.total})`;
        distritoSel.appendChild(o);
      });
    }
  });

  distritoSel.addEventListener('change', () => {
    APP.geo.distrito = distritoSel.value || null;
    actualizarDashboard();
  });

  btnLimpiar?.addEventListener('click', () => {
    regionSel.value = ''; provinciaSel.value = ''; distritoSel.value = '';
    APP.geo = { region:null, provincia:null, distrito:null };
    provinciaSel.disabled = true; distritoSel.disabled = true;
    actualizarDashboard();
  });
}

/* Actualiza las métricas del resumen según filtro geográfico activo */
async function actualizarDashboard() {
  if (APP.vista !== 'resumen') return;
  // Si hay filtro geográfico, obtener detalle filtrado y recalcular
  const { region, provincia, distrito } = APP.geo;
  if (!region && !provincia && !distrito) {
    if (APP.resumenData) renderResumen(APP.resumenData);
    return;
  }
  showLoad('Filtrando datos...');
  try {
    const filtros = {};
    if (region)   filtros.region   = region;
    if (provincia)filtros.provincia= provincia;
    if (distrito) filtros.distrito = distrito;
    const rows = await DATA.getDetalle(filtros);
    // Recalcular resumen local
    const estados = {}, sectores = {};
    let totalItems = 0;
    rows.forEach(r => {
      const e = r.estado || 'Sin registro';
      const s = r.sector || 'Sin sector';
      estados[e] = (estados[e]||0)+1;
      sectores[s]= (sectores[s]||0)+1;
      totalItems += r.items||0;
    });
    const total = rows.length;
    const estadosArr = E_ORDER.map(n => ({
      nombre:n, cantidad:estados[n]||0,
      porcentaje: total>0 ? parseFloat(((estados[n]||0)/total*100).toFixed(1)) : 0
    }));
    renderResumen({ totalUE:total, totalItems, estados:estadosArr,
      sectores: Object.entries(sectores).map(([n,c])=>({nombre:n,cantidad:c})).sort((a,b)=>b.cantidad-a.cantidad).slice(0,10)
    });
  } catch(e) { console.error(e); }
  finally { hideLoad(); }
}

/* ── RESUMEN ──────────────────────────────────────────────── */
async function cargarResumen() {
  showLoad('Cargando resumen...');
  try {
    const d = await DATA.getResumen();
    APP.resumenData = d;
    renderResumen(d);
  } catch(e) {
    $('#onpe-bars').innerHTML = '';
    $('#onpe-bars').appendChild(errEl('Error: ' + e.message));
  } finally { hideLoad(); }
}

function renderResumen(data) {
  const total = data.totalUE || 0;
  $('#m-total').textContent  = fmt(total);
  $('#m-items').textContent  = fmt(data.totalItems);
  const ct = data.estados.find(e=>e.nombre==='Cierre Total');
  const sr = data.estados.find(e=>e.nombre==='Sin registro');
  $('#m-ct').textContent = fmt(ct?.cantidad);
  $('#m-sr').textContent = fmt(sr?.cantidad);
  if ($('#m-pct-ct') && total>0) {
    $('#m-pct-ct').textContent = ct ? ct.porcentaje+'%' : '0%';
  }

  // Label del subheader
  const lbl = $('#resumen-sub');
  if (lbl) {
    const { region, provincia, distrito } = APP.geo;
    lbl.textContent = distrito ? `📍 ${distrito}` : provincia ? `📍 ${provincia}` : region ? `📍 ${region}` : `Total: ${fmt(total)} UEs`;
  }

  renderBarsOnpe(data.estados, total);
  renderGlobalBar(data.estados);
  renderSectores(data.sectores);
}

function renderBarsOnpe(estados, total) {
  const wrap = $('#onpe-bars');
  if (!wrap) return;
  wrap.innerHTML = '';
  const maxC = Math.max(...E_ORDER.map(n => (estados.find(e=>e.nombre===n)||{}).cantidad||0), 1);

  E_ORDER.forEach((nombre, i) => {
    const est = estados.find(e=>e.nombre===nombre) || { cantidad:0, porcentaje:0 };
    const cfg = ESTADOS_CFG[nombre];
    const hPct = Math.round(est.cantidad / maxC * 100);

    const col = document.createElement('div');
    col.className = 'bar-col';
    col.innerHTML = `
      <div class="bar-icon">${cfg.emoji}</div>
      <div class="bar-num">${fmt(est.cantidad)}</div>
      <div class="bar-pct ${cfg.badge}">${est.porcentaje}%</div>
      <div class="bar-track">
        <div class="bar-fill ${cfg.clase}" style="height:0" data-h="${hPct}"></div>
      </div>
      <div class="bar-name">${nombre}</div>
    `;
    col.style.animationDelay = (i*0.07)+'s';
    col.addEventListener('click', () => { APP.filtroEstado = nombre; setVista('detalle'); cargarDetalle(); });
    wrap.appendChild(col);
  });

  requestAnimationFrame(() => {
    $$('.bar-fill[data-h]').forEach((b,i) => {
      setTimeout(() => { b.style.height = b.dataset.h + '%'; }, 80 + i*60);
    });
  });
}

function renderGlobalBar(estados) {
  const wrap = $('#global-bar');
  if (!wrap) return;
  wrap.innerHTML = '';
  E_ORDER.forEach(nombre => {
    const est = estados.find(e=>e.nombre===nombre);
    if (!est || !est.cantidad) return;
    const cfg = ESTADOS_CFG[nombre];
    const s = document.createElement('div');
    s.className = 'gb-seg ' + cfg.clase;
    s.style.width = '0';
    s.title = `${nombre}: ${est.porcentaje}%`;
    wrap.appendChild(s);
    requestAnimationFrame(() => setTimeout(() => { s.style.width = est.porcentaje+'%'; }, 250));
  });
}

function renderSectores(sectores) {
  const wrap = $('#sectores-lista');
  if (!wrap) return;
  wrap.innerHTML = '';
  const cols = ['#0a2855','#1a4b8c','#2d7dd2','#27ae60','#f39c12','#e67e22','#e74c3c','#9b59b6','#16a085','#2c3e50'];
  sectores.slice(0,10).forEach((s,i) => {
    const d = document.createElement('div');
    d.className = 'sector-row';
    d.innerHTML = `<div class="sector-dot" style="background:${cols[i%cols.length]}"></div>
      <div class="sector-name">${s.nombre}</div>
      <div class="sector-cnt">${fmt(s.cantidad)}</div>`;
    wrap.appendChild(d);
  });
}

/* ── MAPA ─────────────────────────────────────────────────── */
let mapaIniciado = false;

async function initMapa() {
  if (!mapaIniciado) {
    MAPA.init('mapa-svg-container', onDepClick);
    mapaIniciado = true;
  }
  showLoad('Cargando mapa...');
  try {
    const d = await DATA.getRegiones();
    APP.regionesData = d;
    MAPA.updateData(d);
    renderMapaSidebar(d);
  } catch(e) {
    $('#geo-lista').innerHTML='';
    $('#geo-lista').appendChild(errEl(e.message));
  } finally { hideLoad(); }
}

function onDepClick(depId, depNombre, info) {
  APP.geo.region   = depId;
  APP.geo.provincia= null;
  APP.geo.distrito = null;
  // Sincronizar combo
  const cr = $('#combo-region');
  if (cr) { cr.value = depId; cr.dispatchEvent(new Event('change')); }
  renderMapaSidebar(APP.regionesData, depId);
  mostrarDetalleMapaPanel(info);
}

function renderMapaSidebar(data, selectedId=null) {
  const lista = $('#geo-lista');
  if (!lista) return;
  lista.innerHTML = '';
  const sorted = [...data].sort((a,b)=>a.nombre.localeCompare(b.nombre));
  sorted.forEach(item => {
    const pct = item.porcentajeCierre||0;
    const d = document.createElement('div');
    d.className = 'geo-item' + (item.nombre===selectedId?' selected':'');
    d.innerHTML = `
      <div>
        <div class="geo-nombre">${item.nombre}</div>
        <div class="geo-sub">${fmt(item.total)} UEs · ${pct}% cierre</div>
        <div class="geo-bar-mini"><div class="geo-bar-fill" style="width:${pct}%"></div></div>
      </div>
      <div class="geo-total">${fmt(item.total)}</div>`;
    d.addEventListener('click', () => {
      MAPA.DEPS.forEach(dep => {
        if (dep.id === item.nombre) {
          // Simular click en el path del SVG
          const path = document.querySelector(`#peru-svg g[data-id="${item.nombre}"] path`);
          if (path) path.dispatchEvent(new MouseEvent('click', { bubbles:true }));
        }
      });
    });
    lista.appendChild(d);
  });
}

function mostrarDetalleMapaPanel(info) {
  const panel = $('#geo-detalle-panel');
  if (!panel) return;
  if (!info) { panel.style.display='none'; return; }
  panel.style.display='block';
  const wrap = $('#geo-estado-wrap');
  if (!wrap) return;
  wrap.innerHTML = '';
  const total = info.total||1;
  E_ORDER.forEach(nombre => {
    const cnt = info.estados?.[nombre]||0;
    if (!cnt) return;
    const cfg = ESTADOS_CFG[nombre];
    const pct = parseFloat((cnt/total*100).toFixed(1));
    const d = document.createElement('div');
    d.className = 'geo-est-row';
    d.innerHTML = `<span class="geo-est-emoji">${cfg.emoji}</span>
      <span class="geo-est-name">${nombre}</span>
      <div class="geo-est-bar"><div class="geo-est-fill ${cfg.clase}" style="width:${pct}%"></div></div>
      <span class="geo-est-cnt">${fmt(cnt)}</span>
      <span class="geo-est-pct ${cfg.badge}">${pct}%</span>`;
    wrap.appendChild(d);
  });
}

/* ── DETALLE UEs ──────────────────────────────────────────── */
async function cargarDetalle(extra={}) {
  showLoad('Cargando unidades...');
  try {
    const f = { ...extra };
    if (APP.filtroEstado)  f.estado   = APP.filtroEstado;
    if (APP.geo.region)    f.region   = APP.geo.region;
    if (APP.geo.provincia) f.provincia= APP.geo.provincia;
    if (APP.geo.distrito)  f.distrito = APP.geo.distrito;
    const d = await DATA.getDetalle(f);
    APP.dataTabla = d;
    APP.pagina = 1;
    renderTabla(d);
    updateDetalleTit();
  } catch(e) {
    $('#tabla-wrap').innerHTML='';
    $('#tabla-wrap').appendChild(errEl(e.message));
  } finally { hideLoad(); }
}

function renderTabla(data) {
  const ini = (APP.pagina-1)*APP.perPag;
  const pag = data.slice(ini, ini+APP.perPag);
  const wrap = $('#tabla-wrap');
  if (!data.length) {
    wrap.innerHTML = '<div class="empty-st"><span>📋</span><p>Sin resultados con los filtros aplicados</p></div>';
    $('#paginacion').innerHTML='';
    return;
  }
  wrap.innerHTML = `
    <div class="tbl-scroll">
    <table>
      <thead><tr>
        <th>#</th><th>Cód</th><th>Unidad Ejecutora</th><th>Sector</th>
        <th>Departamento</th><th>Provincia</th><th>Distrito</th><th>Estado</th><th>Ítems</th>
      </tr></thead>
      <tbody id="tbody"></tbody>
    </table></div>`;
  const tbody = $('#tbody');
  pag.forEach((r,i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="td-n">${ini+i+1}</td>
      <td class="td-cod">${r.codUE||'—'}</td>
      <td class="td-ue" title="${r.ue}">${r.ue}</td>
      <td class="td-s">${r.sector||'—'}</td>
      <td class="td-s">${r.departamento||'—'}</td>
      <td class="td-s">${r.provincia||'—'}</td>
      <td class="td-s">${r.distrito||'—'}</td>
      <td>${badge(r.estado)}</td>
      <td class="td-it">${fmt(r.items)}</td>`;
    tbody.appendChild(tr);
  });
  renderPag(data.length);
}

function renderPag(total) {
  const pages = Math.ceil(total/APP.perPag);
  const wrap  = $('#paginacion');
  wrap.innerHTML = `<span class="pag-info">${fmt(total)} registros</span>`;
  if (pages<=1) return;
  const add = (lbl, pg, dis=false, act=false) => {
    const b = document.createElement('button');
    b.className='pag-btn'+(act?' active':'');
    b.textContent=lbl; b.disabled=dis;
    b.onclick=()=>{ APP.pagina=pg; renderTabla(APP.dataTabla); };
    wrap.appendChild(b);
  };
  add('«',1, APP.pagina===1);
  add('‹',APP.pagina-1, APP.pagina===1);
  const s=Math.max(1,APP.pagina-2), e=Math.min(pages,s+4);
  for(let p=s;p<=e;p++) add(p,p,false,p===APP.pagina);
  add('›',APP.pagina+1,APP.pagina===pages);
  add('»',pages,APP.pagina===pages);
}

function updateDetalleTit() {
  const el = $('#detalle-titulo');
  if(!el) return;
  let t = 'Todas las UEs';
  if(APP.filtroEstado) t = APP.filtroEstado;
  if(APP.geo.region)   t += ' · '+APP.geo.region;
  if(APP.geo.provincia)t += ' › '+APP.geo.provincia;
  if(APP.geo.distrito) t += ' › '+APP.geo.distrito;
  t += ` (${fmt(APP.dataTabla.length)})`;
  el.textContent = t;
}

function initFiltrosEstado() {
  const wrap = $('#filtros-estado');
  if(!wrap) return;
  wrap.innerHTML = '';
  const addBtn = (lbl, val) => {
    const b=document.createElement('button');
    b.className='fbtn'+(val===''?' active':'');
    b.textContent=lbl; b.dataset.e=val;
    wrap.appendChild(b);
  };
  addBtn('Todos','');
  E_ORDER.forEach(n=>{ const c=ESTADOS_CFG[n]; addBtn(c.emoji+' '+n, n); });
  wrap.addEventListener('click', e=>{
    const b=e.target.closest('.fbtn');
    if(!b) return;
    $$('.fbtn',wrap).forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    APP.filtroEstado = b.dataset.e || null;
    APP.pagina=1;
    if(APP.filtroEstado) renderTabla(APP.dataTabla.filter(r=>r.estado===APP.filtroEstado));
    else renderTabla(APP.dataTabla);
  });
}

/* ── BÚSQUEDA OPTIMIZADA ──────────────────────────────────── */
function initBusqueda() {
  const input  = $('#busqueda-input');
  const wrap   = $('#busqueda-results');
  if(!input||input.dataset.ok) return;
  input.dataset.ok='1';

  input.addEventListener('input', () => {
    clearTimeout(APP.searchTimer);
    const q = input.value.trim();
    if(q.length<2) { wrap.classList.remove('show'); return; }
    wrap.innerHTML='<div class="search-loading">🔍 Buscando...</div>';
    wrap.classList.add('show');
    APP.searchTimer = setTimeout(()=>doSearch(q), 300);
  });
  input.addEventListener('blur', ()=>{ setTimeout(()=>wrap.classList.remove('show'),180); });
}

async function doSearch(q) {
  const wrap = $('#busqueda-results');
  try {
    const data = await DATA.buscar(q);
    if(!data.length) {
      wrap.innerHTML='<div class="search-empty">Sin resultados para "'+q+'"</div>';
      return;
    }
    wrap.innerHTML='';
    data.forEach(r => {
      const d=document.createElement('div');
      d.className='search-item';
      d.innerHTML=`
        <div class="si-left">
          <div class="si-ue">${highlight(r.ue,q)}</div>
          <div class="si-meta">${r.codUE?'#'+r.codUE+' · ':''}${r.sector} · ${r.departamento}${r.provincia?' / '+r.provincia:''}</div>
        </div>
        <div class="si-right">${badge(r.estado)}<span class="si-items">${fmt(r.items)} ítems</span></div>`;
      d.addEventListener('click',()=>{
        APP.geo.region = r.departamento||null;
        APP.filtroEstado = null;
        // Ir a detalle y buscar esa UE
        APP.dataTabla = [r];
        setVista('detalle');
        renderTabla([r]);
        $('#detalle-titulo').textContent = r.ue;
        wrap.classList.remove('show');
      });
      wrap.appendChild(d);
    });
  } catch(e) {
    wrap.innerHTML=`<div class="search-empty">Error: ${e.message}</div>`;
  }
}

function highlight(text, q) {
  if(!q) return text;
  const re = new RegExp('('+q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')', 'gi');
  return text.replace(re,'<mark>$1</mark>');
}

function focusBusqueda() {
  setTimeout(()=>$('#busqueda-input')?.focus(), 100);
}

/* ── INIT ─────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', async () => {
  // Timestamp
  const ts = $('#ts');
  if(ts) ts.textContent = new Date().toLocaleString('es-PE');

  initNav();
  initCombos();
  initFiltrosEstado();
  initBusqueda();

  // Botón ir a mapa desde métrica
  $('#btn-ver-mapa')?.addEventListener('click', ()=>setVista('mapa'));

  // Botón ver detalle desde mapa
  $('#btn-ver-det-geo')?.addEventListener('click', ()=>{
    APP.filtroEstado=null; APP.pagina=1;
    setVista('detalle'); cargarDetalle();
  });

  // MAPA SVG (init en blank)
  MAPA.init('mapa-svg-container', (depId, depNombre, info) => {
    APP.geo.region = depId; APP.geo.provincia=null; APP.geo.distrito=null;
    mostrarDetalleMapaPanel(info);
    renderMapaSidebar(APP.regionesData, depId);
    // Sincronizar combo
    const cr=$('#combo-region');
    if(cr) { cr.value=depId; cr.dispatchEvent(new Event('change')); }
  });

  // Cargar resumen + regiones en paralelo
  showLoad('Iniciando sistema...');
  try {
    const [resumen, regiones] = await Promise.all([DATA.getResumen(), DATA.getRegiones()]);
    APP.resumenData = resumen;
    APP.regionesData = regiones;
    renderResumen(resumen);
    // Disparar evento para llenar combo región
    document.dispatchEvent(new CustomEvent('regionesLoaded', { detail: regiones }));
  } catch(e) {
    console.error(e);
    $('#onpe-bars')?.appendChild(errEl('Error cargando datos: '+e.message));
  } finally { hideLoad(); }
});
