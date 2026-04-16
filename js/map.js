/* map.js — Mapa SVG real del Perú por departamentos */
const MAPA = (() => {

  // Paths SVG del Perú geográficamente correctos (viewBox 0 0 600 800)
  // Basado en coordenadas geográficas reales simplificadas
  const DEPS = [
    {
      id: 'TUMBES', nombre: 'TUMBES',
      d: 'M 78 48 L 98 42 L 110 52 L 115 68 L 105 80 L 88 82 L 72 70 Z',
      lx: 94, ly: 62
    },
    {
      id: 'PIURA', nombre: 'PIURA',
      d: 'M 55 82 L 105 80 L 115 68 L 122 95 L 118 135 L 100 155 L 72 148 L 52 125 L 48 100 Z',
      lx: 87, ly: 118
    },
    {
      id: 'LAMBAYEQUE', nombre: 'LAMBAYEQUE',
      d: 'M 52 155 L 72 148 L 85 162 L 82 188 L 60 190 L 45 175 Z',
      lx: 65, ly: 172
    },
    {
      id: 'CAJAMARCA', nombre: 'CAJAMARCA',
      d: 'M 85 155 L 100 155 L 118 135 L 145 128 L 172 138 L 178 170 L 165 205 L 140 218 L 108 210 L 90 192 L 82 188 L 85 162 Z',
      lx: 132, ly: 175
    },
    {
      id: 'AMAZONAS', nombre: 'AMAZONAS',
      d: 'M 145 128 L 175 118 L 210 112 L 228 135 L 225 165 L 205 185 L 178 170 L 165 205 Z',
      lx: 195, ly: 148
    },
    {
      id: 'LA LIBERTAD', nombre: 'LA LIBERTAD',
      d: 'M 60 190 L 82 188 L 90 192 L 108 210 L 112 238 L 95 262 L 68 258 L 45 235 L 42 210 Z',
      lx: 78, ly: 228
    },
    {
      id: 'SAN MARTIN', nombre: 'SAN MARTÍN',
      d: 'M 165 205 L 178 170 L 205 185 L 225 165 L 250 178 L 265 205 L 255 238 L 230 252 L 200 242 L 175 225 L 155 215 Z',
      lx: 215, ly: 213
    },
    {
      id: 'LORETO', nombre: 'LORETO',
      d: 'M 210 112 L 248 98 L 310 88 L 370 95 L 408 118 L 420 158 L 415 205 L 400 248 L 375 272 L 340 285 L 305 280 L 275 268 L 255 238 L 265 205 L 250 178 L 225 165 L 228 135 Z',
      lx: 335, ly: 185
    },
    {
      id: 'ANCASH', nombre: 'ÁNCASH',
      d: 'M 68 258 L 95 262 L 112 238 L 140 250 L 152 278 L 148 312 L 118 328 L 88 320 L 62 298 L 55 272 Z',
      lx: 105, ly: 290
    },
    {
      id: 'HUANUCO', nombre: 'HUÁNUCO',
      d: 'M 140 250 L 175 225 L 200 242 L 225 238 L 248 255 L 252 290 L 235 320 L 210 338 L 180 328 L 155 305 L 148 278 L 152 278 Z',
      lx: 200, ly: 288
    },
    {
      id: 'UCAYALI', nombre: 'UCAYALI',
      d: 'M 255 238 L 275 268 L 305 280 L 340 285 L 358 312 L 355 358 L 340 395 L 318 425 L 288 435 L 262 415 L 248 380 L 250 345 L 248 308 L 252 290 L 248 255 Z',
      lx: 308, ly: 348
    },
    {
      id: 'LIMA', nombre: 'LIMA',
      d: 'M 62 298 L 88 320 L 118 328 L 148 312 L 155 305 L 180 328 L 175 362 L 155 388 L 128 398 L 95 390 L 70 365 L 52 335 L 48 308 Z',
      lx: 112, ly: 355
    },
    {
      id: 'CALLAO', nombre: 'CALLAO',
      d: 'M 48 332 L 62 328 L 65 342 L 52 348 Z',
      lx: 56, ly: 338
    },
    {
      id: 'PASCO', nombre: 'PASCO',
      d: 'M 180 328 L 210 338 L 235 320 L 252 338 L 248 370 L 228 382 L 205 368 L 190 348 Z',
      lx: 220, ly: 352
    },
    {
      id: 'JUNIN', nombre: 'JUNÍN',
      d: 'M 205 368 L 228 382 L 248 370 L 262 385 L 265 418 L 248 448 L 222 455 L 198 440 L 185 415 L 188 390 Z',
      lx: 228, ly: 415
    },
    {
      id: 'HUANCAVELICA', nombre: 'HUANCAVELICA',
      d: 'M 155 388 L 175 362 L 205 368 L 188 390 L 185 415 L 172 435 L 148 428 L 132 408 L 130 388 Z',
      lx: 165, ly: 412
    },
    {
      id: 'ICA', nombre: 'ICA',
      d: 'M 95 390 L 128 398 L 155 388 L 130 388 L 132 408 L 128 442 L 105 462 L 78 455 L 58 428 L 52 400 Z',
      lx: 98, ly: 428
    },
    {
      id: 'AYACUCHO', nombre: 'AYACUCHO',
      d: 'M 172 435 L 185 415 L 198 440 L 222 455 L 235 488 L 222 520 L 198 532 L 172 520 L 155 495 L 148 465 L 148 428 Z',
      lx: 192, ly: 478
    },
    {
      id: 'APURIMAC', nombre: 'APURÍMAC',
      d: 'M 222 455 L 248 448 L 265 465 L 272 492 L 258 515 L 235 520 L 222 520 L 235 488 Z',
      lx: 252, ly: 488
    },
    {
      id: 'CUSCO', nombre: 'CUSCO',
      d: 'M 265 418 L 288 435 L 318 425 L 345 442 L 362 472 L 355 510 L 332 535 L 305 545 L 278 535 L 258 515 L 272 492 L 265 465 L 248 448 Z',
      lx: 310, ly: 482
    },
    {
      id: 'MADRE DE DIOS', nombre: 'MADRE DE DIOS',
      d: 'M 318 425 L 340 395 L 355 358 L 390 360 L 425 378 L 445 415 L 435 455 L 408 475 L 380 480 L 355 468 L 345 442 L 362 472 Z',
      lx: 392, ly: 422
    },
    {
      id: 'PUNO', nombre: 'PUNO',
      d: 'M 305 545 L 332 535 L 355 510 L 380 515 L 398 545 L 390 585 L 362 608 L 328 612 L 300 595 L 285 568 Z',
      lx: 340, ly: 568
    },
    {
      id: 'AREQUIPA', nombre: 'AREQUIPA',
      d: 'M 172 520 L 198 532 L 222 520 L 235 520 L 258 515 L 278 535 L 285 568 L 280 605 L 255 625 L 215 632 L 178 620 L 145 595 L 128 558 L 132 525 L 148 508 L 155 495 Z',
      lx: 212, ly: 575
    },
    {
      id: 'MOQUEGUA', nombre: 'MOQUEGUA',
      d: 'M 255 625 L 280 605 L 300 595 L 315 618 L 308 648 L 280 658 L 255 645 Z',
      lx: 285, ly: 632
    },
    {
      id: 'TACNA', nombre: 'TACNA',
      d: 'M 255 645 L 280 658 L 308 648 L 328 612 L 345 628 L 338 665 L 308 680 L 270 672 L 248 655 Z',
      lx: 296, ly: 655
    }
  ];

  function getColor(pct) {
    if (pct === null || pct === undefined) return '#c8d6e5';
    if (pct >= 80) return '#0d6e3a';
    if (pct >= 60) return '#27ae60';
    if (pct >= 40) return '#f39c12';
    if (pct >= 20) return '#e67e22';
    return '#c0392b';
  }

  let onSelectCb = null;
  let dataMap = {};
  let selectedId = null;

  function init(containerId, onSelect) {
    onSelectCb = onSelect;
    render(containerId, []);
  }

  function render(containerId, regData) {
    dataMap = {};
    (regData || []).forEach(r => { dataMap[r.nombre.toUpperCase()] = r; });

    const container = document.getElementById(containerId);
    if (!container) return;

    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '35 40 420 650');
    svg.setAttribute('id', 'peru-svg');
    svg.style.cssText = 'width:100%;height:100%;display:block;';

    // Sombra drop filter
    const defs = document.createElementNS(NS, 'defs');
    defs.innerHTML = `
      <filter id="dep-shadow" x="-5%" y="-5%" width="110%" height="110%">
        <feDropShadow dx="0" dy="1" stdDeviation="1.5" flood-color="rgba(0,0,0,0.18)"/>
      </filter>`;
    svg.appendChild(defs);

    DEPS.forEach(dep => {
      const info = dataMap[dep.id] || null;
      const pct  = info ? info.porcentajeCierre : null;

      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'dep-group');
      g.setAttribute('data-id', dep.id);

      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', dep.d);
      path.setAttribute('fill', getColor(pct));
      path.setAttribute('stroke', '#fff');
      path.setAttribute('stroke-width', '1.2');
      path.setAttribute('stroke-linejoin', 'round');
      path.style.cssText = 'cursor:pointer;transition:filter 0.15s,stroke-width 0.15s;filter:url(#dep-shadow)';

      // Label solo si caben (Callao es muy pequeño)
      if (dep.id !== 'CALLAO') {
        const text = document.createElementNS(NS, 'text');
        text.setAttribute('x', dep.lx);
        text.setAttribute('y', dep.ly);
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('dominant-baseline', 'middle');
        text.setAttribute('font-size', dep.id === 'MADRE DE DIOS' ? '7' : dep.id === 'LORETO' ? '9' : '8');
        text.setAttribute('font-weight', '700');
        text.setAttribute('fill', pct !== null && pct >= 40 ? '#fff' : '#1a2332');
        text.setAttribute('pointer-events', 'none');
        text.setAttribute('font-family', 'Barlow Condensed, sans-serif');
        text.setAttribute('letter-spacing', '0.3');

        // Abreviar nombres largos
        const label = dep.nombre.length > 10 ? dep.nombre.substring(0,9)+'.' : dep.nombre;
        text.textContent = label;
        g.appendChild(text);

        if (info) {
          const pctText = document.createElementNS(NS, 'text');
          pctText.setAttribute('x', dep.lx);
          pctText.setAttribute('y', dep.ly + 10);
          pctText.setAttribute('text-anchor', 'middle');
          pctText.setAttribute('font-size', '7');
          pctText.setAttribute('fill', pct >= 40 ? 'rgba(255,255,255,0.85)' : '#5a6a7e');
          pctText.setAttribute('pointer-events', 'none');
          pctText.setAttribute('font-family', 'Barlow, sans-serif');
          pctText.textContent = pct + '%';
          g.appendChild(pctText);
        }
      }

      // Tooltip nativo
      const title = document.createElementNS(NS, 'title');
      title.textContent = dep.nombre + (info ? ` | ${info.total} UEs | ${pct}% cierre` : ' | Sin datos');
      path.appendChild(title);

      // Eventos hover / click
      const tooltip = document.getElementById('map-tooltip');
      path.addEventListener('mouseenter', (e) => {
        if (dep.id !== selectedId) path.setAttribute('stroke-width', '2.5');
        if (tooltip) {
          tooltip.style.display = 'block';
          tooltip.innerHTML = `<strong>${dep.nombre}</strong>${info ? `${info.total} UEs · ${pct}% cierre total` : 'Sin datos'}`;
        }
      });
      path.addEventListener('mousemove', (e) => {
        if (tooltip) {
          tooltip.style.left = (e.clientX + 14) + 'px';
          tooltip.style.top  = (e.clientY - 8) + 'px';
        }
      });
      path.addEventListener('mouseleave', () => {
        if (dep.id !== selectedId) path.setAttribute('stroke-width', '1.2');
        if (tooltip) tooltip.style.display = 'none';
      });
      path.addEventListener('click', () => {
        // Reset anterior
        document.querySelectorAll('#peru-svg path').forEach(p => {
          p.setAttribute('stroke', '#fff');
          p.setAttribute('stroke-width', '1.2');
        });
        path.setAttribute('stroke', '#0a2855');
        path.setAttribute('stroke-width', '3');
        selectedId = dep.id;
        if (onSelectCb) onSelectCb(dep.id, dep.nombre, info);
      });

      g.insertBefore(path, g.firstChild);
      svg.appendChild(g);
    });

    container.innerHTML = '';
    container.appendChild(svg);
  }

  function updateData(regData) {
    dataMap = {};
    (regData || []).forEach(r => { dataMap[r.nombre.toUpperCase()] = r; });
    DEPS.forEach(dep => {
      const info = dataMap[dep.id] || null;
      const pct  = info ? info.porcentajeCierre : null;
      const path = document.querySelector(`#peru-svg [data-id="${dep.id}"] path, #peru-svg g[data-id="${dep.id}"] path`);
      if (path) path.setAttribute('fill', getColor(pct));
    });
  }

  return { init, render, updateData, DEPS };
})();
