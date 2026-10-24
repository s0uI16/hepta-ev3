import { Router } from "express";
import { exigirRol } from "../auth.js";
import { registrarAcceso } from "../db.js";

const TIPOS = ["acceso_indebido", "dato_extraviado", "phishing", "otro"];
const SEVERIDADES = ["baja", "media", "alta"];
const ESTADOS = ["abierto", "en_revision", "cerrado"];

const CONSULTA_BASE = `
  SELECT i.id, i.tipo, i.severidad, i.descripcion, i.estado, i.creado_en,
         i.cerrado_en, i.nota_cierre,
         r.nombre AS reportado_por, c.nombre AS cerrado_por
  FROM incidentes i
  JOIN usuarios r ON r.id = i.reportado_por
  LEFT JOIN usuarios c ON c.id = i.cerrado_por
`;

export function rutasIncidentes(db, exigir) {
  const router = Router();

  // POST /api/incidentes — cualquier trabajador puede reportar
  router.post("/", exigir, (req, res) => {
    const { tipo, severidad } = req.body ?? {};
    const descripcion = String(req.body?.descripcion ?? "").trim();

    if (!TIPOS.includes(tipo)) return res.status(400).json({ error: "Tipo de incidente no válido" });
    if (!SEVERIDADES.includes(severidad)) return res.status(400).json({ error: "Severidad no válida" });
    if (descripcion.length < 10 || descripcion.length > 1000) {
      return res.status(400).json({ error: "Describe lo ocurrido (entre 10 y 1000 caracteres)" });
    }

    const info = db
      .prepare("INSERT INTO incidentes (tipo, severidad, descripcion, reportado_por) VALUES (?, ?, ?, ?)")
      .run(tipo, severidad, descripcion, req.usuario.id);

    registrarAcceso(db, {
      usuarioId: req.usuario.id,
      usuarioTexto: req.usuario.usuario,
      evento: "incidente_reportado",
      detalle: `Incidente #${info.lastInsertRowid} (${tipo}, ${severidad})`,
    });

    res.status(201).json({ id: info.lastInsertRowid });
  });

  // GET /api/incidentes — el dueño ve todos; el trabajador solo los que reportó
  router.get("/", exigir, (req, res) => {
    const filas =
      req.usuario.rol === "dueno"
        ? db.prepare(`${CONSULTA_BASE} ORDER BY i.id DESC`).all()
        : db.prepare(`${CONSULTA_BASE} WHERE i.reportado_por = ? ORDER BY i.id DESC`).all(req.usuario.id);
    res.json(filas);
  });

  // PATCH /api/incidentes/:id — solo el dueño cambia el estado; para cerrar exige una nota
  router.patch("/:id", exigir, exigirRol("dueno"), (req, res) => {
    const id = Number(req.params.id);
    const { estado } = req.body ?? {};
    const nota = String(req.body?.nota_cierre ?? "").trim();

    if (!ESTADOS.includes(estado)) return res.status(400).json({ error: "Estado no válido" });

    const actual = db.prepare("SELECT id, estado FROM incidentes WHERE id = ?").get(id);
    if (!actual) return res.status(404).json({ error: "Incidente no encontrado" });
    if (actual.estado === "cerrado") return res.status(409).json({ error: "El incidente ya está cerrado" });

    if (estado === "cerrado") {
      if (nota.length < 5) return res.status(400).json({ error: "Para cerrar el incidente indica qué se hizo" });
      db.prepare(
        "UPDATE incidentes SET estado = 'cerrado', cerrado_por = ?, cerrado_en = datetime('now'), nota_cierre = ? WHERE id = ?"
      ).run(req.usuario.id, nota, id);
    } else {
      db.prepare("UPDATE incidentes SET estado = ? WHERE id = ?").run(estado, id);
    }

    registrarAcceso(db, {
      usuarioId: req.usuario.id,
      usuarioTexto: req.usuario.usuario,
      evento: estado === "cerrado" ? "incidente_cerrado" : "incidente_actualizado",
      detalle: `Incidente #${id} → ${estado}`,
    });

    res.json({ ok: true });
  });

  return router;
}
