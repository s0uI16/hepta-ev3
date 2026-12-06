import { DatabaseSync } from "node:sqlite";

export function abrirBase(ruta = process.env.DB_PATH || "hepta.db") {
  const db = new DatabaseSync(ruta);
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario        TEXT NOT NULL UNIQUE,
      nombre         TEXT NOT NULL,
      rol            TEXT NOT NULL CHECK (rol IN ('dueno', 'trabajador')),
      hash_clave     TEXT NOT NULL,
      activo         INTEGER NOT NULL DEFAULT 1,
      creado_en      TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sesiones (
      token          TEXT PRIMARY KEY,
      usuario_id     INTEGER NOT NULL REFERENCES usuarios(id),
      ultima_accion  INTEGER NOT NULL,
      creada_en      TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sesiones_invalidadas (
      token_hash TEXT PRIMARY KEY,
      motivo     TEXT NOT NULL,
      expira_en  INTEGER NOT NULL
    );
  
    

    -- Registro de accesos: solo se agrega, nunca se edita ni se borra.
    CREATE TABLE IF NOT EXISTS registro_accesos (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id     INTEGER REFERENCES usuarios(id),
      usuario_texto  TEXT NOT NULL,
      evento         TEXT NOT NULL,
      modulo         TEXT,
      detalle        TEXT,
      fecha          TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TRIGGER IF NOT EXISTS registro_accesos_sin_update
    BEFORE UPDATE ON registro_accesos
    BEGIN SELECT RAISE(ABORT, 'El registro de accesos no se puede modificar'); END;

    CREATE TRIGGER IF NOT EXISTS registro_accesos_sin_delete
    BEFORE DELETE ON registro_accesos
    BEGIN SELECT RAISE(ABORT, 'El registro de accesos no se puede borrar'); END;

    CREATE TABLE IF NOT EXISTS incidentes (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo           TEXT NOT NULL CHECK (tipo IN ('acceso_indebido', 'dato_extraviado', 'phishing', 'otro')),
      severidad      TEXT NOT NULL CHECK (severidad IN ('baja', 'media', 'alta')),
      descripcion    TEXT NOT NULL,
      estado         TEXT NOT NULL DEFAULT 'abierto' CHECK (estado IN ('abierto', 'en_revision', 'cerrado')),
      reportado_por  INTEGER NOT NULL REFERENCES usuarios(id),
      creado_en      TEXT NOT NULL DEFAULT (datetime('now')),
      cerrado_por    INTEGER REFERENCES usuarios(id),
      cerrado_en     TEXT,
      nota_cierre    TEXT
    );

    CREATE TABLE IF NOT EXISTS revocaciones (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id     INTEGER NOT NULL REFERENCES usuarios(id),
      ejecutado_por  INTEGER NOT NULL REFERENCES usuarios(id),
      motivo         TEXT,
      fecha          TEXT NOT NULL DEFAULT (datetime('now')),
      ms_en_ejecutar INTEGER
    );
  `);

  return db;
}

export function registrarAcceso(db, { usuarioId = null, usuarioTexto, evento, modulo = null, detalle = null }) {
  db.prepare(
    `INSERT INTO registro_accesos (usuario_id, usuario_texto, evento, modulo, detalle)
     VALUES (?, ?, ?, ?, ?)`
  ).run(usuarioId, usuarioTexto, evento, modulo, detalle);
}

// node:sqlite no trae db.transaction(): este ayudante hace BEGIN / COMMIT y revierte si algo falla.
export function enTransaccion(db, trabajo) {
  db.exec("BEGIN");
  try {
    const resultado = trabajo();
    db.exec("COMMIT");
    return resultado;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
