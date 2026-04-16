/* data.js — PMBSO capa de datos optimizada */
const DATA = (() => {
  const URL_BASE = 'https://script.google.com/macros/s/AKfycbykkBOCgsaZGYz2jz09FtTUTDcrNIafFBTWF1S_gRdeV-LcIQ1LpD9hE17nzFESp7kD/exec';
  const TTL = 8 * 60 * 1000;
  const mem = {};

  async function req(p) {
    const k = JSON.stringify(p);
    const n = Date.now();
    if (mem[k] && n - mem[k].t < TTL) return mem[k].d;
    const u = new URL(URL_BASE);
    Object.entries(p).forEach(([a,b]) => u.searchParams.set(a,b));
    const ctrl = new AbortController();
    const tid  = setTimeout(() => ctrl.abort(), 25000);
    const r = await fetch(u.toString(), { redirect:'follow', signal: ctrl.signal });
    clearTimeout(tid);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    if (d.error) throw new Error(d.error);
    mem[k] = { d, t: n };
    return d;
  }

  const getResumen    = ()                  => req({ action:'resumen' });
  const getRegiones   = ()                  => req({ action:'regiones' });
  const getProvincias = (r)                 => req({ action:'provincias', region:r });
  const getDistritos  = (r,p)               => req({ action:'distritos', region:r, provincia:p });
  const getDetalle    = (f={})              => req({ action:'detalle', ...f });
  const buscar        = (q)                 => req({ action:'buscar', q });
  const preload       = ()                  => Promise.allSettled([getResumen(), getRegiones()]);

  return { getResumen, getRegiones, getProvincias, getDistritos, getDetalle, buscar, preload };
})();
