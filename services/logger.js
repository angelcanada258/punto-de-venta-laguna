/**
 * services/logger.js
 * Log de errores en archivo, para diagnosticar problemas después de que pasaron
 * (la consola de la app instalada normalmente no se ve).
 *
 * Si no hay `KAAN_DATA_DIR` (modo `npm start` web), el servicio queda en no-op.
 */

const fs = require('node:fs');
const path = require('node:path');

function pad(n) { return String(n).padStart(2, '0'); }

function fechaCorta(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function noopLogger() {
  return {
    enabled: false,
    error: () => {},
    warn: () => {}
  };
}

function createLogger({ dataDir, maxDias = 30 } = {}) {
  if (!dataDir) return noopLogger();

  const logsDir = path.join(dataDir, 'logs');
  try { fs.mkdirSync(logsDir, { recursive: true }); } catch {}

  function limpiarLogsViejos() {
    try {
      const limite = Date.now() - maxDias * 24 * 60 * 60 * 1000;
      for (const nombre of fs.readdirSync(logsDir)) {
        if (!/^error-\d{4}-\d{2}-\d{2}\.log$/.test(nombre)) continue;
        const ruta = path.join(logsDir, nombre);
        const stat = fs.statSync(ruta);
        if (stat.mtimeMs < limite) fs.rmSync(ruta, { force: true });
      }
    } catch (err) {
      console.error('[logger] limpieza de logs falló:', err);
    }
  }

  function escribir(nivel, contexto, err) {
    try {
      const archivo = path.join(logsDir, `error-${fechaCorta()}.log`);
      const detalle = err instanceof Error ? (err.stack || err.message) : String(err ?? '');
      const linea = `[${new Date().toISOString()}] [${nivel}] [${contexto}] ${detalle}\n`;
      fs.appendFileSync(archivo, linea, 'utf8');
      limpiarLogsViejos();
    } catch (writeErr) {
      console.error('[logger] no se pudo escribir el log:', writeErr);
    }
  }

  return {
    enabled: true,
    error: (contexto, err) => { console.error(`[${contexto}]`, err); escribir('ERROR', contexto, err); },
    warn: (contexto, mensaje) => { console.warn(`[${contexto}]`, mensaje); escribir('WARN', contexto, mensaje); }
  };
}

module.exports = { createLogger };
