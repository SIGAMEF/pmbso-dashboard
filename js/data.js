/* ============================================================
   data.js — Capa de datos PMBSO 2027-2029
   URL del Apps Script integrada directamente
   ============================================================ */

const DATA = (() => {
  // URL del Web App de Apps Script (fija — no requiere configuración)
  const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbykkBOCgsaZGYz2jz09FtTUTDcrNIafFBTWF1S_gRdeV-LcIQ1LpD9hE17nzFESp7kD/exec';

  // Cache en memoria con TTL de 5 minutos
  const cache = {};
  const CACHE_TTL = 5 * 60 * 1000;

  function cache_clear() { Object.keys(cache).forEach(k => delete cache[k]); }

  // ── Llamada base con caché ────────────────────────────────
  async function call(params) {
    const key = JSON.stringify(params);
    const now = Date.now();

    // Retornar del caché si es válido
    if (cache[key] && (now - cache[key].ts) < CACHE_TTL) {
      return cache[key].data;
    }

    const url = new URL(SCRIPT_URL);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

    const res = await fetch(url.toString(), {
      method: 'GET',
      redirect: 'follow',
      cache: 'no-store'
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    cache[key] = { data, ts: now };
    return data;
  }

  // ── API pública ───────────────────────────────────────────
  async function getResumen()                     { return call({ action: 'resumen' }); }
  async function getRegiones()                    { return call({ action: 'regiones' }); }
  async function getProvincias(region)            { return call({ action: 'provincias', region }); }
  async function getDistritos(region, provincia)  { return call({ action: 'distritos', region, provincia }); }
  async function getDetalle(filtros = {})         { return call({ action: 'detalle', ...filtros }); }
  async function buscar(q)                        { return call({ action: 'buscar', q }); }

  return { getResumen, getRegiones, getProvincias, getDistritos, getDetalle, buscar, cache_clear };
})();
