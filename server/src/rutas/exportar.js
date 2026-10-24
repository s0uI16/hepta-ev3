import { Router } from "express";
import { exigirRol } from "../auth.js";
import { registrarAcceso } from "../db.js";

export function celdaCsv(valor) {
  if (valor === null || valor === undefined) return "";
  let texto = String(valor);
  // Una celda que empieza con = + - @ se interpreta como fórmula en Excel: se neutraliza.
  if (/^[=+\-@\t\r]/.test(texto)) texto = "'" + texto;
  if (/[",\n\r]/.test(texto)) texto = `"${texto.replace(/"/g, '""')}"`;
  return texto;
}

export function aCsv(columnas, filas) {
  const encabezado = columnas.map(celdaCsv).join(",");
  const cuerpo = filas.map((f) => columnas.map((c) => celdaCsv(f[c])).join(","));
  // BOM para que Excel abra bien las tildes
  return "\uFEFF" + [encabezado, ...cuerpo].join("\r\n") + "\r\n";
}

export function rutasExportar(db, exigir) {
  const router = Router();

  function enviar(res, nombre, csv) {
    const fecha = new Date().toISOString().slice(0, 10);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${nombre}-${fecha}.csv"`);
    res.send(csv);
  }

  router.get("/accesos.csv", exigir, exigirRol("dueno"), (req, res) => {
    const filas = db
      .prepare(
        `SELECT fecha, usuario_texto AS usuario, evento, modulo, detalle
         FROM registro_accesos ORDER BY id DESC`
      )
      .all();
    registrarAcceso(db, {
      usuarioId: req.usuario.id,
      usuarioTexto: req.usuario.usuario,
      evento: "exportacion",
      detalle: "accesos.csv",
    });
    enviar(res, "hepta-accesos", aCsv(["fecha", "usuario", "evento", "modulo", "detalle"], filas));
  });

  router.get("/incidentes.csv", exigir, exigirRol("dueno"), (req, res) => {
    const filas = db
      .prepare(
        `SELECT i.id, i.creado_en, i.tipo, i.severidad, i.estado, i.descripcion,
                r.nombre AS reportado_por, i.cerrado_en, i.nota_cierre
         FROM incidentes i JOIN usuarios r ON r.id = i.reportado_por
         ORDER BY i.id DESC`
      )
      .all();
    registrarAcceso(db, {
      usuarioId: req.usuario.id,
      usuarioTexto: req.usuario.usuario,
      evento: "exportacion",
      detalle: "incidentes.csv",
    });
    enviar(
      res,
      "hepta-incidentes",
      aCsv(
        ["id", "creado_en", "tipo", "severidad", "estado", "descripcion", "reportado_por", "cerrado_en", "nota_cierre"],
        filas
      )
    );
  });

  return router;
}
