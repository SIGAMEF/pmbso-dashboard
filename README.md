# PMBSO 2027-2029 — Sistema de Seguimiento de Cumplimiento

Dashboard web inspirado en el sistema ONPE para visualizar el cumplimiento de la PMBSO.

---

## 📁 Estructura de archivos

```
pmbso2027/
├── index.html                  ← Página principal
├── css/
│   └── styles.css              ← Estilos
├── js/
│   ├── data.js                 ← Capa de datos (llama al Apps Script)
│   ├── map.js                  ← Mapa SVG del Perú interactivo
│   └── app.js                  ← Lógica principal
└── appsscript/
    └── Code.gs                 ← Backend Google Apps Script
```

---

## 🚀 Instrucciones de despliegue

### PASO 1 — Configurar el Apps Script (backend)

1. Abre tu Google Sheet: https://docs.google.com/spreadsheets/d/1UzBt7uXDYp7Y4a8oMPO7ukExxOIx0rFdkuPaGIJSDOE
2. Ve a **Extensiones → Apps Script**
3. Borra el contenido del editor y pega todo el contenido de `appsscript/Code.gs`
4. Haz clic en **Guardar** (ícono 💾)
5. Haz clic en **Implementar → Nueva implementación**
6. Tipo: **Aplicación web**
7. Configuración:
   - **Ejecutar como:** Yo (tu cuenta)
   - **Quién tiene acceso:** Cualquier persona
8. Haz clic en **Implementar**
9. Autoriza los permisos cuando se soliciten
10. **Copia la URL** que aparece (formato: `https://script.google.com/macros/s/ABC.../exec`)

> ⚠️ **IMPORTANTE:** Cada vez que modifiques el script, debes crear una **nueva implementación** (no actualizar) para que los cambios surtan efecto.

---

### PASO 2 — Subir el frontend a GitHub Pages

1. Crea un repositorio en GitHub (p.ej. `pmbso-dashboard`)
2. Sube todos los archivos manteniendo la estructura de carpetas:
   ```
   git init
   git add .
   git commit -m "PMBSO Dashboard inicial"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/pmbso-dashboard.git
   git push -u origin main
   ```
3. Ve a **Settings → Pages**
4. Source: **Deploy from a branch** → `main` → `/root`
5. Tu sitio estará en: `https://TU_USUARIO.github.io/pmbso-dashboard/`

---

### PASO 3 — Conectar el frontend con el backend

1. Abre el dashboard en tu navegador
2. En la barra superior, pega la URL del Apps Script del Paso 1
3. Haz clic en **💾 Guardar y cargar**
4. La URL se guarda en el navegador (localStorage), por lo que solo necesitas hacerlo una vez por dispositivo

---

## 📊 Columnas del Sheet PMBSO2027 utilizadas

| Columna | Índice | Descripción |
|---------|--------|-------------|
| FASECOD | 0 | Código de fase |
| UE NOMBRE | 1 | Nombre de la Unidad Ejecutora |
| TIPO GOB | 2 | Tipo de gobierno |
| SECTOR (DGPP) | 3 | Sector según DGPP |
| PLIEGO (DGPP) | 4 | Pliego según DGPP |
| ESPECIALISTA ASIGNADO 2026 | 5 | Especialista |
| Sector | 6 | Sector |
| Departamento | 7 | Departamento / Región |
| Provincia | 8 | Provincia |
| Distrito | 9 | Distrito |
| AD HOC (*) | 10 | Indicador Ad Hoc |
| FASE ENCONTRADA | 11 | Fase encontrada |
| ESTADO_FASE | 12 | **Estado** (clave para el dashboard) |
| CANTIDAD_ITEM | 13 | Cantidad de ítems |

---

## 🎨 Estados y su representación

| Estado | Emoji | Significado |
|--------|-------|-------------|
| Cierre Total | 🏆 | Presentación completa |
| Cierre Fase | ✅ | Fase cerrada correctamente |
| Cierre Parcial | ⏳ | Avance parcial registrado |
| Abierto | 🔓 | En proceso de presentación |
| Sin registro | ❌ | Sin información registrada |

---

## 🔧 Modificaciones futuras

- Para cambiar el Sheet ID, edita la constante `SHEET_ID` en `Code.gs`
- Para cambiar el nombre de la hoja, edita `SHEET_NAME` en `Code.gs`
- Para agregar más columnas, ajusta el objeto `COL` en `Code.gs`
- Para cambiar colores de estados, edita `ESTADOS_CONFIG` en `app.js`

---

## ⚠️ CORS y Apps Script

El Apps Script automáticamente maneja CORS al configurarse como aplicación web con acceso público. No se necesita configuración adicional.

Si hay errores de CORS, verifica:
1. La implementación esté configurada como "Cualquier persona" (no "Cualquier persona con cuenta de Google")
2. Estés usando la URL `/exec` y no `/dev`
