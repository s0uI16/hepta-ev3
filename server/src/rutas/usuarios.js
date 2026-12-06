import { Router } from "express";
import {
  exigirRol,
  hashearClave,
  claveValida,
  invalidarSesiones,
} from "../auth.js";

import { registrarAcceso, enTransaccion } from "../db.js";

export function rutasUsuarios(db, exigir) {
  const router = Router();
  const soloDueno = [exigir, exigirRol("dueno")];

  // GET /api/usuarios
  router.get("/", ...soloDueno, (req, res) => {
    const filas = db
      .prepare(
        `SELECT u.id, u.usuario, u.nombre, u.rol, u.activo, u.creado_en,
                (SELECT MAX(fecha) FROM registro_accesos r
                 WHERE r.usuario_id = u.id
                 AND r.evento = 'login') AS ultimo_login
         FROM usuarios u
         ORDER BY u.activo DESC, u.nombre`
      )
      .all();

    res.json(filas);
  });

  // POST /api/usuarios
  // Crear una cuenta de trabajador.
  router.post("/", ...soloDueno, (req, res) => {
    const usuario = String(req.body?.usuario ?? "")
      .trim()
      .toLowerCase();

    const nombre = String(req.body?.nombre ?? "").trim();
    const clave = req.body?.clave;

    if (!/^[a-z0-9._-]{3,30}$/.test(usuario)) {
      return res.status(400).json({
        error: "El usuario debe tener 3 a 30 caracteres",
      });
    }

    if (nombre.length < 2 || nombre.length > 60) {
      return res.status(400).json({
        error: "Ingresa el nombre del trabajador",
      });
    }

    if (!claveValida(clave)) {
      return res.status(400).json({
        error: "La contraseña inicial debe tener al menos 8 caracteres",
      });
    }

    const existe = db
      .prepare("SELECT id FROM usuarios WHERE usuario = ?")
      .get(usuario);

    if (existe) {
      return res.status(409).json({
        error: "Ese nombre de usuario ya existe",
      });
    }

    const info = db
      .prepare(
        `INSERT INTO usuarios (usuario, nombre, rol, hash_clave)
         VALUES (?, ?, 'trabajador', ?)`
      )
      .run(usuario, nombre, hashearClave(clave));

    registrarAcceso(db, {
      usuarioId: req.usuario.id,
      usuarioTexto: req.usuario.usuario,
      evento: "cuenta_creada",
      detalle: `Cuenta '${usuario}' creada`,
    });

    res.status(201).json({
      id: info.lastInsertRowid,
      usuario,
      nombre,
      rol: "trabajador",
      activo: 1,
    });
  });

  // PATCH /api/usuarios/:id
  // Editar cuenta sin eliminar su historial.
  router.patch("/:id", ...soloDueno, (req, res) => {
    const id = Number(req.params.id);
    const nombre = String(req.body?.nombre ?? "").trim();
    const clave = req.body?.clave;

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "Identificador inválido",
      });
    }

    const objetivo = db
      .prepare(
        `SELECT id, usuario, nombre, rol, activo
         FROM usuarios WHERE id = ?`
      )
      .get(id);

    if (!objetivo) {
      return res.status(404).json({
        error: "Usuario no encontrado",
      });
    }

    if (objetivo.rol !== "trabajador") {
      return res.status(403).json({
        error: "Solo puedes editar cuentas de trabajadores",
      });
    }

    if (nombre.length < 2 || nombre.length > 60) {
      return res.status(400).json({
        error: "El nombre debe tener entre 2 y 60 caracteres",
      });
    }

    const cambiarClave = clave !== undefined && clave !== "";

    if (cambiarClave) {
      if (
        typeof clave !== "string" ||
        !claveValida(clave) ||
        Buffer.byteLength(clave, "utf8") > 72
      ) {
        return res.status(400).json({
          error: "Contraseña inválida",
        });
      }
    }

    enTransaccion(db, () => {
      db.prepare(
        "UPDATE usuarios SET nombre = ? WHERE id = ?"
      ).run(nombre, id);

    if (cambiarClave) {
      db.prepare(
        "UPDATE usuarios SET hash_clave = ? WHERE id = ?"
      ).run(hashearClave(clave), id);
      
      invalidarSesiones(
      db,
      id,
      "Tu contraseña fue restablecida. Vuelve a iniciar sesión."
     );
}

      registrarAcceso(db, {
        usuarioId: req.usuario.id,
        usuarioTexto: req.usuario.usuario,
        evento: "cuenta_editada",
        detalle: cambiarClave
          ? `Cuenta '${objetivo.usuario}' actualizada. Contraseña restablecida y sesiones invalidadas.`
          : `Cuenta '${objetivo.usuario}' actualizada. Nombre modificado.`,
      });
    });

    res.json({
      ok: true,
      id,
      nombre,
      sesionesInvalidadas: cambiarClave,
    });
  });

  // POST /api/usuarios/:id/revocar
  // Revocar el acceso y cerrar todas sus sesiones.
  router.post("/:id/revocar", ...soloDueno, (req, res) => {
    const inicio = Date.now();
    const id = Number(req.params.id);

    const motivo =
      String(req.body?.motivo ?? "").trim().slice(0, 200) ||
      null;

    if (!motivo) {
      return res.status(400).json({
        error: "Debes indicar el motivo de la revocación",
      });
    }

    const objetivo = db
      .prepare(
        "SELECT id, usuario, rol, activo FROM usuarios WHERE id = ?"
      )
      .get(id);

    if (!objetivo) {
      return res.status(404).json({
        error: "Usuario no encontrado",
      });
    }

    if (objetivo.id === req.usuario.id) {
      return res.status(400).json({
        error: "No puedes revocar tu propio acceso",
      });
    }

    if (!objetivo.activo) {
      return res.status(409).json({
        error: "Ese acceso ya estaba revocado",
      });
    }

    const ms = enTransaccion(db, () => {
      db.prepare(
        "UPDATE usuarios SET activo = 0 WHERE id = ?"
      ).run(id);

      invalidarSesiones(
      db,
      id,
      "Tu acceso fue revocado. Contacta al dueño del local."
      );

      const ms = Date.now() - inicio;

      db.prepare(
        `INSERT INTO revocaciones
         (usuario_id, ejecutado_por, motivo, ms_en_ejecutar)
         VALUES (?, ?, ?, ?)`
      ).run(id, req.usuario.id, motivo, ms);

      registrarAcceso(db, {
        usuarioId: req.usuario.id,
        usuarioTexto: req.usuario.usuario,
        evento: "acceso_revocado",
        detalle: `Acceso de '${objetivo.usuario}' revocado${
          motivo ? `: ${motivo}` : ""
        }`,
      });

      return ms;
    });

    res.json({
      ok: true,
      usuario: objetivo.usuario,
      ms_en_ejecutar: ms,
    });
  });

  // POST /api/usuarios/:id/reactivar
  router.post("/:id/reactivar", ...soloDueno, (req, res) => {
    const id = Number(req.params.id);

    const objetivo = db
      .prepare(
        "SELECT id, usuario, activo FROM usuarios WHERE id = ?"
      )
      .get(id);

    if (!objetivo) {
      return res.status(404).json({
        error: "Usuario no encontrado",
      });
    }

    if (objetivo.activo) {
      return res.status(409).json({
        error: "Ese acceso ya está activo",
      });
    }

    db.prepare(
      "UPDATE usuarios SET activo = 1 WHERE id = ?"
    ).run(id);

    registrarAcceso(db, {
      usuarioId: req.usuario.id,
      usuarioTexto: req.usuario.usuario,
      evento: "acceso_reactivado",
      detalle: `Acceso de '${objetivo.usuario}' reactivado`,
    });

    res.json({ ok: true });
  });

  // GET /api/usuarios/revocaciones
  // Consultar el acta de revocaciones.
  router.get("/revocaciones", ...soloDueno, (req, res) => {
    const filas = db
      .prepare(
        `SELECT r.id, r.fecha, r.motivo, r.ms_en_ejecutar,
                u.usuario AS revocado,
                e.usuario AS ejecutado_por
         FROM revocaciones r
         JOIN usuarios u ON u.id = r.usuario_id
         JOIN usuarios e ON e.id = r.ejecutado_por
         ORDER BY r.id DESC`
      )
      .all();

    res.json(filas);
  });

  return router;
}