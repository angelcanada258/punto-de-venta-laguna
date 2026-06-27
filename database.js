const Database = require('better-sqlite3');
const { createCajaRepository } = require('./services/caja-repository');

function createDatabase(filename = process.env.SQLITE_FILE || (() => {
  // En Electron, electron-main.js pone ELECTRON_APP_DATA → datos en %APPDATA%/KaanLuum
  if (process.env.ELECTRON_APP_DATA) return require('node:path').join(process.env.ELECTRON_APP_DATA, 'kaan_luum.db');
  if (process.env.VERCEL) return require('node:path').join('/tmp', 'kaan_luum.db');
  return require('node:path').join(__dirname, 'kaan_luum.db');
})()) {
  const db = new Database(filename);
  db.pragma('journal_mode = WAL');
  // FULL = cada venta confirmada se escribe a disco de forma segura. Protege la
  // información incluso ante un corte de luz / apagón (negocio que opera a diario).
  db.pragma('synchronous = FULL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS tickets (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      tipo_visitante TEXT NOT NULL CHECK(tipo_visitante IN ('adulto', 'niño', 'local')),
      precio INTEGER NOT NULL,
      color_brazalete TEXT NOT NULL,
      prefijo TEXT NOT NULL DEFAULT 'KL',
      activo INTEGER NOT NULL DEFAULT 1
    );

    INSERT OR IGNORE INTO tickets
      (id, nombre, tipo_visitante, precio, color_brazalete, prefijo, activo)
    VALUES
      ('nacional', 'Nacional', 'adulto', 250, 'rosa', 'NCNL', 1),
      ('extranjero', 'Extranjero', 'adulto', 350, 'rojo', 'EXT', 1),
      ('agencia', 'Agencia', 'adulto', 200, 'azul', 'AGNC', 1),
      ('nino', 'Niño', 'niño', 150, 'amarillo', 'NÑ', 1),
      ('local', 'Local / Tulumense', 'local', 100, 'verde', 'LOCAL', 1),
      ('inapam', 'INAPAM', 'adulto', 150, 'naranja', 'INPM', 1),
      ('cortesia', 'Cortesía', 'adulto', 0, 'blanco', 'CRT', 1);

    UPDATE tickets SET prefijo = 'AGNC' WHERE id = 'agencia'  AND prefijo <> 'AGNC';
    UPDATE tickets SET prefijo = 'INPM' WHERE id = 'inapam'   AND prefijo <> 'INPM';
    UPDATE tickets SET prefijo = 'NÑ'   WHERE id = 'nino'     AND prefijo <> 'NÑ';
    UPDATE tickets SET prefijo = 'CRT'  WHERE id = 'cortesia' AND prefijo <> 'CRT';
  `);

  const caja = createCajaRepository(db);

  return {
    close: () => db.close(),
    caja
  };
}

let defaultRepository;
function getDefaultRepository() {
  if (!defaultRepository) defaultRepository = createDatabase();
  return defaultRepository;
}

module.exports = {
  createDatabase,
  getDefaultRepository
};
