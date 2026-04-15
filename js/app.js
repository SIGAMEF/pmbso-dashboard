/* ============================================================
   app.js — Lógica principal PMBSO 2027-2029
   Rediseño estilo ONPE con barras verticales
   ============================================================ */

// ── CONFIG DE ESTADOS ────────────────────────────────────────
const ESTADOS_CONFIG = {
  'Cierre Total':   { emoji: '🏆', clase: 'color-cierre-total',   badge: 'badge-cierre-total',   desc: 'Presentación completa',         color: '#27ae60' },
  'Cierre Fase':    { emoji: '✅', clase: 'color-cierre-fase',    badge: 'badge-cierre-fase',    desc: 'Fase cerrada correctamente',    color: '#2d7dd2' },
  'Cierre Parcial': { emoji: '⏳', clase: 'color-cierre-parcial', badge: 'badge-cierre-parcial', desc: 'Avance parcial registrado',      color: '#f39c12' },
  'Abierto':        { emoji: '🔓', clase: 'color-abierto',        badge: 'badge-abierto',        desc: 'En proceso de presentación',    color: '#e67e22' },
  'Sin registro':   { emoji: '❌', clase: 'color-sin-registro',   badge: 'badge-sin-registro',   desc: 'Sin información registrada',    color: '#95a5a6' },
};

const ESTADO_ORDER = ['Cierre Total', 'Cierre Fase', 'Cierre Parcial', 'Abierto', 'Sin registro'];

// ── ESTADO GLOBAL ────────────────────────────────────────────
const APP = {
  vista: 'resumen',
  geo: { region: null, provincia: null, distrito: null },
  filtroEstado: null,
  paginaActual: 1,
  itemsPorPagina: 20,
  dataTabla: [],
  resumenData: null,
};

// ── HELPERS ──────────────────────────────────────────────────
function $(sel, ctx = document) { return ctx.querySelector(sel); }
function $$(sel, ctx = document) { return [...ctx.querySelectorAll(sel)]; }

function showLoading(msg = 'Cargando datos...') {
  const ol = $('#loading-overlay');
  const msgEl = $('#loading-msg');
  if (msgEl) msgEl.textContent = msg;
  ol.classList.add('show');
}

function hideLoading() { $('#loading-overlay').classList.remove('show'); }

function showError(msg) {
  hideLoading();
  const el = document.createElement('div');
  el.className = 'error-msg fade-up';
  el.innerHTML = `<span>⚠️</span> ${msg}`;
  return el;
}

function badgeEstado(estado) {
  const cfg = ESTADOS_CONFIG[estado] || ESTADOS_CONFIG['Sin registro'];
  return `<span class="estado-badge ${cfg.badge}">${cfg.emoji} ${estado}</span>`;
}

function numFmt(n) { return n?.toLocaleString('es-PE') ?? '—'; }

// ── NAVEGACIÓN ───────────────────────────────────────────────
function initNav() {
  $$('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => setVista(btn.dataset.vista));
  });
}

function setVista(vista) {
  APP.vista = vista;
  $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.vista === vista));
  $$('.vista').forEach(v => v.classList.toggle('active', v.id === `vista-${vista}`));

  if (vista === 'resumen' && !APP.resumenData) cargarResumen();
  if (vista === 'mapa') cargarMapa();
  if (vista === 'busqueda') initBusqueda();
}

// ── VISTA: RESUMEN ───────────────────────────────────────────
async function cargarResumen() {
  showLoading('Cargando resumen general...');
  try {
    const data = await DATA.getResumen();
    APP.resumenData = data;
    renderResumen(data);
  } catch (e) {
    const wrap = $('#onpe-bars-wrap');
    wrap.innerHTML = '';
    wrap.appendChild(showError('Error al cargar datos: ' + e.message));
  } finally {
    hideLoading();
  }
}

function renderResumen(data) {
  // Métricas superiores
  $('#metrica-total-ue').textContent = numFmt(data.totalUE);
  $('#metrica-total-items').textContent = numFmt(data.totalItems);

  const cierreTotal = data.estados.find(e => e.nombre === 'Cierre Total');
  const sinReg = data.estados.find(e => e.nombre === 'Sin registro');
  $('#metrica-cierre-total').textContent = cierreTotal ? numFmt(cierreTotal.cantidad) : 0;
  $('#metrica-sin-reg').textContent = sinReg ? numFmt(sinReg.cantidad) : 0;

  const totalLabel = $('#resumen-total-label');
  if (totalLabel) totalLabel.textContent = `Total: ${numFmt(data.totalUE)} UEs`;

  // Barras verticales estilo ONPE
  renderOnpeBars(data.estados, data.totalUE);

  // Barra global stacked
  renderBarraGlobal(data.estados, data.totalUE);

  // Sectores
  renderSectores(data.sectores);
}

// ── BARRAS VERTICALES ESTILO ONPE ────────────────────────────
function renderOnpeBars(estados, totalUE) {
  const wrap = $('#onpe-bars-wrap');
  if (!wrap) return;
  wrap.innerHTML = '';

  // Calcular max para escalar barras
  const maxCant = Math.max(...ESTADO_ORDER.map(n => {
    const e = estados.find(x => x.nombre === n);
    return e ? e.cantidad : 0;
  }), 1);

  const barsContainer = document.createElement('div');
  barsContainer.className = 'onpe-bars-container';

  ESTADO_ORDER.forEach(nombre => {
    const est = estados.find(e => e.nombre === nombre);
    const cantidad = est ? est.cantidad : 0;
    const pct = est ? est.porcentaje : 0;
    const heightPct = Math.round((cantidad / maxCant) * 100);
    const cfg = ESTADOS_CONFIG[nombre] || ESTADOS_CONFIG['Sin registro'];

    const col = document.createElement('div');
    col.className = 'onpe-bar-col';
    col.title = `${nombre}: ${numFmt(cantidad)} UEs (${pct}%)`;

    col.innerHTML = `
      <div class="onpe-bar-icon">${cfg.emoji}</div>
      <div class="onpe-bar-label-top">${numFmt(cantidad)}</div>
      <div class="onpe-bar-pct-badge ${cfg.badge}">${pct}%</div>
      <div class="onpe-bar-track">
        <div class="onpe-bar-fill ${cfg.clase}" style="height:0%" data-target="${heightPct}"></div>
      </div>
      <div class="onpe-bar-name">${nombre}</div>
      <div class="onpe-bar-desc">${cfg.desc}</div>
    `;

    col.addEventListener('click', () => {
      setVista('detalle');
      cargarDetalleGlobal(nombre);
    });

    barsContainer.appendChild(col);
  });

  wrap.appendChild(barsContainer);

  // Animar barras con delay
  requestAnimationFrame(() => {
    $$('.onpe-bar-fill[data-target]').forEach((b, i) => {
      setTimeout(() => {
        b.style.height = b.dataset.target + '%';
      }, 150 + i * 80);
    });
  });
}

function renderBarraGlobal(estados, total) {
  const wrap = $('#barra-global');
  if (!wrap) return;
  wrap.innerHTML = '';

  ESTADO_ORDER.forEach(nombre => {
    const est = estados.find(e => e.nombre === nombre);
    if (!est || est.cantidad === 0) return;
    const cfg = ESTADOS_CONFIG[nombre] || ESTADOS_CONFIG['Sin registro'];
    const seg = document.createElement('div');
    seg.className = 'barra-global-seg ' + cfg.clase;
    seg.style.width = '0%';
    seg.title = `${nombre}: ${est.porcentaje}%`;
    wrap.appendChild(seg);
    requestAnimationFrame(() => {
      setTimeout(() => { seg.style.width = est.porcentaje + '%'; }, 300);
    });
  });
}

function renderSectores(sectores) {
  const wrap = $('#sectores-lista');
  if (!wrap) return;
  wrap.innerHTML = '';
  const colores = ['#0a2855','#1a4b8c','#2d7dd2','#27ae60','#f39c12','#e67e22','#e74c3c','#9b59b6','#16a085','#2c3e50'];
  sectores.slice(0, 10).forEach((s, i) => {
    const div = document.createElement('div');
    div.className = 'sector-item';
    div.innerHTML = `
      <div class="sector-dot" style="background:${colores[i % colores.length]}"></div>
      <div class="sector-nombre">${s.nombre}</div>
      <div class="sector-cant">${numFmt(s.cantidad)}</div>
    `;
    wrap.appendChild(div);
  });
}

// ── VISTA: MAPA ──────────────────────────────────────────────
async function cargarMapa() {
  if (!$('#peru-mapa')) {
    MAPA.init('mapa-svg-container', onRegionSelect);
  }

  showLoading('Cargando datos geográficos...');
  try {
    const data = await DATA.getRegiones();
    MAPA.updateData(data);
    renderGeoLista(data, 'region');
  } catch (e) {
    $('#geo-lista').innerHTML = '';
    $('#geo-lista').appendChild(showError(e.message));
  } finally {
    hideLoading();
  }
  updateBreadcrumb();
}

function onRegionSelect(regionId, regionNombre) {
  APP.geo.region = regionId;
  APP.geo.provincia = null;
  APP.geo.distrito = null;
  updateBreadcrumb();
  cargarProvincias(regionId);
}

async function cargarProvincias(region) {
  showLoading('Cargando provincias...');
  try {
    const data = await DATA.getProvincias(region);
    renderGeoLista(data, 'provincia');
  } catch (e) {
    $('#geo-lista').innerHTML = '';
    $('#geo-lista').appendChild(showError(e.message));
  } finally { hideLoading(); }
}

async function cargarDistritosGeo(region, provincia) {
  APP.geo.provincia = provincia;
  APP.geo.distrito = null;
  updateBreadcrumb();
  showLoading('Cargando distritos...');
  try {
    const data = await DATA.getDistritos(region, provincia);
    renderGeoLista(data, 'distrito');
  } catch (e) {
    $('#geo-lista').innerHTML = '';
    $('#geo-lista').appendChild(showError(e.message));
  } finally { hideLoading(); }
}

function renderGeoLista(items, nivel) {
  const lista = $('#geo-lista');
  lista.innerHTML = '';

  if (!items.length) {
    lista.innerHTML = '<div class="empty-state"><span>🗺️</span><p>No hay datos para esta selección</p></div>';
    return;
  }

  items.forEach(item => {
    const pctCierre = item.porcentajeCierre !== undefined ? item.porcentajeCierre :
      (item.total > 0 ? Math.round((item.estados?.['Cierre Total'] || 0) / item.total * 100) : 0);

    const div = document.createElement('div');
    div.className = 'geo-item';
    div.innerHTML = `
      <div>
        <div class="geo-nombre">${item.nombre}</div>
        <div style="font-size:11px;color:#888;margin-top:2px">${numFmt(item.total)} UEs · ${pctCierre}% cierre</div>
        <div class="geo-barra-mini" style="margin-top:5px">
          <div class="geo-barra-fill" style="width:${pctCierre}%"></div>
        </div>
      </div>
      <div class="geo-total">${numFmt(item.total)}</div>
    `;
    div.addEventListener('click', () => {
      if (nivel === 'region') {
        APP.geo.region = item.nombre;
        cargarProvincias(item.nombre);
        updateBreadcrumb();
      } else if (nivel === 'provincia') {
        cargarDistritosGeo(APP.geo.region, item.nombre);
      } else if (nivel === 'distrito') {
        APP.geo.distrito = item.nombre;
        updateBreadcrumb();
        mostrarDetalleGeo();
      }
    });
    lista.appendChild(div);
  });
}

function updateBreadcrumb() {
  const bc = $('#breadcrumb');
  bc.innerHTML = '';

  function addCrumb(label, onClick, isCurrent = false) {
    if (bc.children.length > 0) {
      const sep = document.createElement('span');
      sep.className = 'breadcrumb-sep';
      sep.textContent = '›';
      bc.appendChild(sep);
    }
    const span = document.createElement('span');
    span.className = isCurrent ? 'breadcrumb-current' : 'breadcrumb-item';
    span.textContent = label;
    if (onClick && !isCurrent) span.addEventListener('click', onClick);
    bc.appendChild(span);
  }

  addCrumb('🇵🇪 PERÚ', () => {
    APP.geo = { region: null, provincia: null, distrito: null };
    cargarMapa();
  }, !APP.geo.region);

  if (APP.geo.region) {
    addCrumb(APP.geo.region, () => {
      APP.geo.provincia = null;
      APP.geo.distrito = null;
      updateBreadcrumb();
      cargarProvincias(APP.geo.region);
    }, !APP.geo.provincia);
  }

  if (APP.geo.provincia) {
    addCrumb(APP.geo.provincia, () => {
      APP.geo.distrito = null;
      updateBreadcrumb();
      cargarDistritosGeo(APP.geo.region, APP.geo.provincia);
    }, !APP.geo.distrito);
  }

  if (APP.geo.distrito) {
    addCrumb(APP.geo.distrito, null, true);
  }
}

// ── VISTA: DETALLE UEs ───────────────────────────────────────
async function cargarDetalleGlobal(estadoFiltro = null) {
  setVista('detalle');
  APP.filtroEstado = estadoFiltro;
  APP.geo = { region: null, provincia: null, distrito: null };
  APP.paginaActual = 1;
  await cargarTablaDetalle({});
  if (estadoFiltro) setFiltroEstadoBtn(estadoFiltro);
}

async function mostrarDetalleGeo() {
  setVista('detalle');
  APP.paginaActual = 1;
  await cargarTablaDetalle({
    region: APP.geo.region || undefined,
    provincia: APP.geo.provincia || undefined,
    distrito: APP.geo.distrito || undefined,
  });
}

async function cargarTablaDetalle(filtrosExtra = {}) {
  showLoading('Cargando unidades ejecutoras...');
  try {
    const filtros = { ...filtrosExtra };
    if (APP.filtroEstado) filtros.estado = APP.filtroEstado;
    if (APP.geo.region)    filtros.region = APP.geo.region;
    if (APP.geo.provincia) filtros.provincia = APP.geo.provincia;
    if (APP.geo.distrito)  filtros.distrito = APP.geo.distrito;

    const data = await DATA.getDetalle(filtros);
    APP.dataTabla = data;
    renderTablaUE(data);
    updateDetalleTitulo();
  } catch (e) {
    const wrap = $('#tabla-wrap');
    wrap.innerHTML = '';
    wrap.appendChild(showError(e.message));
  } finally { hideLoading(); }
}

function renderTablaUE(data) {
  const inicio = (APP.paginaActual - 1) * APP.itemsPorPagina;
  const fin = inicio + APP.itemsPorPagina;
  const pagina = data.slice(inicio, fin);
  const wrap = $('#tabla-wrap');

  if (!data.length) {
    wrap.innerHTML = '<div class="empty-state"><span>📋</span><p>No se encontraron unidades ejecutoras con los filtros aplicados</p></div>';
    $('#paginacion').innerHTML = '';
    return;
  }

  const tabla = document.createElement('div');
  tabla.className = 'tabla-wrap fade-up';
  tabla.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>COD</th>
          <th>UNIDAD EJECUTORA</th>
          <th>SECTOR</th>
          <th>DEPARTAMENTO</th>
          <th>PROVINCIA</th>
          <th>DISTRITO</th>
          <th>ESTADO</th>
          <th>ÍTEMS</th>
        </tr>
      </thead>
      <tbody id="tabla-body"></tbody>
    </table>
  `;

  wrap.innerHTML = '';
  wrap.appendChild(tabla);

  const tbody = $('#tabla-body');
  pagina.forEach((row, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="color:#888;font-size:12px">${inicio + i + 1}</td>
      <td style="font-size:11px;color:#888">${row.codUE || '—'}</td>
      <td class="td-ue" title="${row.ue}">${row.ue}</td>
      <td style="font-size:12px;color:#5a6a7e">${row.sector || '—'}</td>
      <td style="font-size:12px">${row.departamento || '—'}</td>
      <td style="font-size:12px">${row.provincia || '—'}</td>
      <td style="font-size:12px">${row.distrito || '—'}</td>
      <td>${badgeEstado(row.estado)}</td>
      <td class="td-items">${numFmt(row.items)}</td>
    `;
    tbody.appendChild(tr);
  });

  renderPaginacion(data.length);
}

function renderPaginacion(total) {
  const totalPags = Math.ceil(total / APP.itemsPorPagina);
  const wrap = $('#paginacion');
  wrap.innerHTML = '';
  if (totalPags <= 1) return;

  const info = document.createElement('span');
  info.className = 'pag-info';
  info.textContent = `${numFmt(total)} registros`;
  wrap.appendChild(info);

  function addBtn(label, page, disabled = false, active = false) {
    const btn = document.createElement('button');
    btn.className = 'pag-btn' + (active ? ' active' : '');
    btn.textContent = label;
    btn.disabled = disabled;
    btn.addEventListener('click', () => {
      APP.paginaActual = page;
      renderTablaUE(APP.dataTabla);
      wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    wrap.appendChild(btn);
  }

  addBtn('«', 1, APP.paginaActual === 1);
  addBtn('‹', APP.paginaActual - 1, APP.paginaActual === 1);

  const start = Math.max(1, APP.paginaActual - 2);
  const end   = Math.min(totalPags, start + 4);
  for (let p = start; p <= end; p++) addBtn(p, p, false, p === APP.paginaActual);

  addBtn('›', APP.paginaActual + 1, APP.paginaActual === totalPags);
  addBtn('»', totalPags, APP.paginaActual === totalPags);
}

function updateDetalleTitulo() {
  const el = $('#detalle-titulo');
  if (!el) return;
  let txt = 'Todas las Unidades Ejecutoras';
  if (APP.filtroEstado) txt = `UEs — ${APP.filtroEstado}`;
  if (APP.geo.region)    txt += ` · ${APP.geo.region}`;
  if (APP.geo.provincia) txt += ` › ${APP.geo.provincia}`;
  if (APP.geo.distrito)  txt += ` › ${APP.geo.distrito}`;
  txt += ` (${numFmt(APP.dataTabla.length)})`;
  el.textContent = txt;
}

function initFiltrosEstado() {
  const wrap = $('#filtros-estado');
  if (!wrap) return;
  wrap.innerHTML = '';

  const todos = document.createElement('button');
  todos.className = 'filtro-btn active';
  todos.textContent = 'Todos';
  todos.dataset.estado = '';
  wrap.appendChild(todos);

  ESTADO_ORDER.forEach(nombre => {
    const cfg = ESTADOS_CONFIG[nombre];
    const btn = document.createElement('button');
    btn.className = 'filtro-btn';
    btn.textContent = `${cfg.emoji} ${nombre}`;
    btn.dataset.estado = nombre;
    wrap.appendChild(btn);
  });

  wrap.addEventListener('click', (e) => {
    const btn = e.target.closest('.filtro-btn');
    if (!btn) return;
    $$('.filtro-btn', wrap).forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    APP.filtroEstado = btn.dataset.estado || null;
    APP.paginaActual = 1;
    renderTablaUE(APP.dataTabla.filter(row =>
      !APP.filtroEstado || row.estado === APP.filtroEstado
    ));
  });
}

function setFiltroEstadoBtn(estado) {
  const wrap = $('#filtros-estado');
  if (!wrap) return;
  $$('.filtro-btn', wrap).forEach(b => {
    b.classList.toggle('active', b.dataset.estado === estado);
  });
}

// ── VISTA: BÚSQUEDA ──────────────────────────────────────────
function initBusqueda() {
  const input = $('#busqueda-input');
  const results = $('#busqueda-results');
  if (!input || input.dataset.init) return;
  input.dataset.init = '1';

  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) { results.classList.remove('show'); return; }
    timer = setTimeout(() => buscarUE(q), 350);
  });

  input.addEventListener('blur', () => {
    setTimeout(() => results.classList.remove('show'), 200);
  });
}

async function buscarUE(q) {
  const results = $('#busqueda-results');
  results.innerHTML = '<div style="padding:16px;text-align:center;color:#888">🔍 Buscando...</div>';
  results.classList.add('show');

  try {
    const data = await DATA.buscar(q);
    renderBusquedaResults(data);
  } catch (e) {
    results.innerHTML = `<div style="padding:16px;color:#c0392b">Error: ${e.message}</div>`;
  }
}

function renderBusquedaResults(data) {
  const results = $('#busqueda-results');
  if (!data.length) {
    results.innerHTML = '<div class="empty-state" style="padding:20px"><span>🔍</span><p>Sin resultados</p></div>';
    return;
  }

  results.innerHTML = '';
  data.forEach(row => {
    const div = document.createElement('div');
    div.className = 'busqueda-result-item';
    div.innerHTML = `
      <div>
        <div class="bri-nombre">${row.ue}</div>
        <div class="bri-meta">${row.codUE ? 'Cod: ' + row.codUE + ' · ' : ''}${row.sector} · ${row.departamento} / ${row.provincia} / ${row.distrito}</div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
        ${badgeEstado(row.estado)}
        <span style="font-size:11px;color:#888">${numFmt(row.items)} ítems</span>
      </div>
    `;
    results.appendChild(div);
  });
}

// ── BOTÓN VER MAPA ───────────────────────────────────────────
function initMapaBtn() {
  const btn = $('#btn-ver-mapa');
  if (btn) btn.addEventListener('click', () => setVista('mapa'));
}

// ── INIT GENERAL ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initFiltrosEstado();
  initMapaBtn();
  initBusqueda();

  // Init mapa SVG
  MAPA.init('mapa-svg-container', (regionId, regionNombre) => {
    APP.geo.region = regionId;
    APP.geo.provincia = null;
    APP.geo.distrito = null;
    cargarProvincias(regionId);
    updateBreadcrumb();
  });

  // Timestamp
  const ts = $('#ts');
  if (ts) ts.textContent = new Date().toLocaleString('es-PE');

  // Cargar datos al inicio directamente
  cargarResumen();
});
