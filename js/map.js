/* ============================================================
   map.js — Mapa SVG del Perú interactivo
   ============================================================ */

const MAPA = (() => {
  // Regiones del Perú con sus paths SVG simplificados
  // viewBox 0 0 500 700
  const REGIONES_SVG = [
    { id: 'TUMBES',        nombre: 'TUMBES',           d: 'M 72 42 L 92 38 L 98 55 L 88 65 L 70 60 Z' },
    { id: 'PIURA',         nombre: 'PIURA',            d: 'M 55 65 L 98 55 L 105 95 L 88 120 L 58 110 L 45 85 Z' },
    { id: 'CAJAMARCA',     nombre: 'CAJAMARCA',        d: 'M 88 120 L 145 110 L 160 145 L 140 190 L 95 185 L 80 155 Z' },
    { id: 'LAMBAYEQUE',    nombre: 'LAMBAYEQUE',       d: 'M 58 110 L 88 120 L 80 155 L 55 148 L 45 130 Z' },
    { id: 'LA LIBERTAD',   nombre: 'LA LIBERTAD',      d: 'M 55 148 L 95 185 L 110 215 L 80 225 L 50 205 L 42 170 Z' },
    { id: 'ANCASH',        nombre: 'ANCASH',           d: 'M 80 225 L 140 190 L 162 225 L 148 265 L 105 268 L 75 250 Z' },
    { id: 'AMAZONAS',      nombre: 'AMAZONAS',         d: 'M 145 110 L 200 100 L 225 140 L 200 180 L 160 145 Z' },
    { id: 'SAN MARTIN',    nombre: 'SAN MARTÍN',       d: 'M 160 145 L 225 140 L 250 180 L 225 220 L 185 225 L 140 190 Z' },
    { id: 'LORETO',        nombre: 'LORETO',           d: 'M 200 100 L 340 80 L 370 150 L 360 250 L 310 280 L 250 260 L 225 220 L 250 180 L 225 140 Z' },
    { id: 'HUANUCO',       nombre: 'HUÁNUCO',          d: 'M 140 190 L 185 225 L 195 270 L 175 305 L 135 295 L 110 260 L 148 265 L 162 225 Z' },
    { id: 'LIMA',          nombre: 'LIMA',             d: 'M 75 250 L 105 268 L 110 260 L 135 295 L 120 345 L 85 348 L 58 320 L 55 280 Z' },
    { id: 'PASCO',         nombre: 'PASCO',            d: 'M 185 225 L 225 220 L 240 260 L 220 295 L 195 270 Z' },
    { id: 'JUNIN',         nombre: 'JUNÍN',            d: 'M 220 295 L 240 260 L 280 265 L 295 310 L 265 340 L 235 335 L 210 315 Z' },
    { id: 'UCAYALI',       nombre: 'UCAYALI',          d: 'M 250 260 L 310 280 L 340 320 L 330 390 L 290 420 L 255 390 L 245 340 L 265 340 L 295 310 L 280 265 Z' },
    { id: 'ICA',           nombre: 'ICA',              d: 'M 58 320 L 85 348 L 95 395 L 65 415 L 38 390 L 32 355 Z' },
    { id: 'HUANCAVELICA',  nombre: 'HUANCAVELICA',     d: 'M 135 295 L 175 305 L 185 345 L 165 375 L 130 370 L 110 340 L 120 345 Z' },
    { id: 'AYACUCHO',      nombre: 'AYACUCHO',         d: 'M 175 305 L 220 295 L 235 335 L 245 375 L 220 415 L 185 410 L 165 375 L 185 345 Z' },
    { id: 'APURIMAC',      nombre: 'APURÍMAC',         d: 'M 235 335 L 265 340 L 285 375 L 265 405 L 245 375 Z' },
    { id: 'CUSCO',         nombre: 'CUSCO',            d: 'M 265 340 L 330 390 L 340 430 L 310 465 L 275 455 L 250 415 L 265 405 L 285 375 Z' },
    { id: 'MADRE DE DIOS', nombre: 'MADRE DE DIOS',   d: 'M 290 420 L 330 390 L 380 380 L 400 430 L 370 470 L 330 480 L 305 460 L 310 465 L 340 430 Z' },
    { id: 'PUNO',          nombre: 'PUNO',             d: 'M 275 455 L 310 465 L 330 480 L 335 530 L 300 560 L 265 540 L 248 500 L 255 470 Z' },
    { id: 'AREQUIPA',      nombre: 'AREQUIPA',         d: 'M 130 370 L 165 375 L 185 410 L 220 415 L 250 415 L 255 470 L 248 500 L 210 520 L 165 510 L 115 480 L 100 440 L 110 400 Z' },
    { id: 'MOQUEGUA',      nombre: 'MOQUEGUA',         d: 'M 210 520 L 248 500 L 265 540 L 250 565 L 225 565 L 205 545 Z' },
    { id: 'TACNA',         nombre: 'TACNA',            d: 'M 225 565 L 250 565 L 265 540 L 300 560 L 295 590 L 262 600 L 230 588 Z' },
    { id: 'CALLAO',        nombre: 'CALLAO',           d: 'M 55 278 L 65 275 L 68 288 L 58 290 Z' },
  ];

  // Paleta por % de Cierre Total
  function getPctColor(pct) {
    if (pct >= 80) return '#0d6e3a';
    if (pct >= 60) return '#27ae60';
    if (pct >= 40) return '#f39c12';
    if (pct >= 20) return '#e67e22';
    return '#c0392b';
  }

  function getFillColor(pct) {
    if (pct === undefined || pct === null) return '#b8d0e8';
    if (pct >= 80) return '#0d6e3a';
    if (pct >= 60) return '#27ae60';
    if (pct >= 40) return '#f39c12';
    if (pct >= 20) return '#e67e22';
    return '#c0392b';
  }

  // Tooltip
  const tooltip = document.createElement('div');
  tooltip.className = 'map-tooltip';
  document.body.appendChild(tooltip);

  let regionesData = [];
  let selectedRegion = null;
  let onSelectCallback = null;

  function init(containerId, onSelect) {
    onSelectCallback = onSelect;
    render(containerId, null);
  }

  function render(containerId, data) {
    regionesData = data || [];
    const container = document.getElementById(containerId);
    if (!container) return;

    // Crear mapa de datos por región
    const dataMap = {};
    regionesData.forEach(r => { dataMap[r.nombre.toUpperCase()] = r; });

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '25 30 400 590');
    svg.setAttribute('id', 'peru-mapa');
    svg.style.width = '100%';

    REGIONES_SVG.forEach(reg => {
      const info = dataMap[reg.id] || null;
      const pct = info ? info.porcentajeCierre : null;

      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', reg.d);
      path.setAttribute('class', 'region-path');
      path.setAttribute('data-id', reg.id);
      path.setAttribute('data-nombre', reg.nombre);
      path.style.fill = getFillColor(pct);
      path.style.stroke = '#ffffff';
      path.style.strokeWidth = '1.5';
      path.style.cursor = 'pointer';
      path.style.transition = 'opacity 0.2s';

      path.addEventListener('mouseenter', (e) => {
        const d = dataMap[reg.id];
        tooltip.style.display = 'block';
        tooltip.innerHTML = `<strong>${reg.nombre}</strong>` +
          (d ? `UEs: ${d.total} | Cierre Total: ${d.porcentajeCierre}%` : 'Sin datos');
        path.style.opacity = '0.75';
      });

      path.addEventListener('mousemove', (e) => {
        tooltip.style.left = (e.clientX + 12) + 'px';
        tooltip.style.top  = (e.clientY - 10) + 'px';
      });

      path.addEventListener('mouseleave', () => {
        tooltip.style.display = 'none';
        path.style.opacity = '1';
      });

      path.addEventListener('click', () => {
        // Quitar selección anterior
        document.querySelectorAll('.region-path').forEach(p => p.style.stroke = '#ffffff');
        path.style.stroke = '#0a2855';
        path.style.strokeWidth = '3';
        selectedRegion = reg.id;
        if (onSelectCallback) onSelectCallback(reg.id, reg.nombre);
      });

      svg.appendChild(path);
    });

    container.innerHTML = '';
    container.appendChild(svg);
  }

  function updateData(data) {
    regionesData = data;
    const dataMap = {};
    data.forEach(r => { dataMap[r.nombre.toUpperCase()] = r; });

    document.querySelectorAll('.region-path').forEach(path => {
      const id = path.getAttribute('data-id');
      const info = dataMap[id] || null;
      const pct = info ? info.porcentajeCierre : null;
      path.style.fill = getFillColor(pct);
    });
  }

  return { init, render, updateData, REGIONES_SVG };
})();
