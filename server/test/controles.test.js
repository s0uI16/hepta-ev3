import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { abrirBase } from "../src/db.js";
import { crearApp } from "../src/app.js";
import { hashearClave, reiniciarBloqueos } from "../src/auth.js";
import { aCsv } from "../src/rutas/exportar.js";

let db, servidor, base;

async function pedir(ruta, { metodo = "GET", cuerpo, cookie } = {}) {
  const res = await fetch(base + ruta, {
    method: metodo,
    headers: {
      ...(cuerpo ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const texto = await res.text();
  let json = null;
  try { json = JSON.parse(texto); } catch { /* respuesta no JSON (ej. CSV) */ }
  return { status: res.status, json, texto, cookie: res.headers.get("set-cookie") };
}

async function iniciarSesion(usuario, clave) {
  const r = await pedir("/api/sesion/login", { metodo: "POST", cuerpo: { usuario, clave } });
  return { ...r, cookie: r.cookie ? r.cookie.split(";")[0] : null };
}

before(async () => {
  db = abrirBase(":memory:");
  const app = crearApp(db, { minutosSesion: 15 });
  await new Promise((ok) => { servidor = app.listen(0, ok); });
  base = `http://localhost:${servidor.address().port}`;
});

after(() => servidor.close());

beforeEach(() => {
  reiniciarBloqueos();
  db.exec("DELETE FROM sesiones; DELETE FROM revocaciones; DELETE FROM incidentes;");
  db.exec("PRAGMA foreign_keys = OFF; DELETE FROM usuarios; PRAGMA foreign_keys = ON;");
  db.prepare("INSERT INTO usuarios (usuario, nombre, rol, hash_clave) VALUES ('dueno','Dueño','dueno',?)").run(hashearClave("clave-dueno-1"));
  db.prepare("INSERT INTO usuarios (usuario, nombre, rol, hash_clave) VALUES ('camila','Camila Soto','trabajador',?)").run(hashearClave("clave-camila-1"));
});

test("A.5.17 · cada trabajador entra con su propia cuenta", async () => {
  const ok = await iniciarSesion("camila", "clave-camila-1");
  assert.equal(ok.status, 200);
  assert.equal(ok.json.usuario.usuario, "camila");

  const mal = await iniciarSesion("camila", "otra-clave-cualquiera");
  assert.equal(mal.status, 401);
});

test("A.5.17 · el acceso revocado deja de responder de inmediato", async () => {
  const sesion = await iniciarSesion("camila", "clave-camila-1");
  assert.equal((await pedir("/api/sesion/yo", { cookie: sesion.cookie })).status, 200);

  const dueno = await iniciarSesion("dueno", "clave-dueno-1");
  const camilaId = db.prepare("SELECT id FROM usuarios WHERE usuario='camila'").get().id;
  const revocar = await pedir(`/api/usuarios/${camilaId}/revocar`, {
    metodo: "POST", cuerpo: { motivo: "Dejó el puesto" }, cookie: dueno.cookie,
  });
  assert.equal(revocar.status, 200);

  // La sesión que ya estaba abierta deja de funcionar, sin esperar a que expire.
  const despues = await pedir("/api/sesion/yo", { cookie: sesion.cookie });
  assert.equal(despues.status, 401);
  assert.equal(
  despues.json.error,
  "Tu acceso fue revocado. Contacta al dueño del local."
  );

  // Y tampoco puede volver a entrar.
  const reingreso = await iniciarSesion("camila", "clave-camila-1");
  assert.equal(reingreso.status, 403);

  // Queda constancia de quién lo hizo.
  const acta = db.prepare("SELECT ejecutado_por, motivo FROM revocaciones").get();
  assert.equal(acta.motivo, "Dejó el puesto");
});

test("A.5.15 · el rol se valida en el servidor, no en la interfaz", async () => {
  const camila = await iniciarSesion("camila", "clave-camila-1");
  assert.equal((await pedir("/api/usuarios", { cookie: camila.cookie })).status, 403);
  assert.equal((await pedir("/api/accesos", { cookie: camila.cookie })).status, 403);
  assert.equal((await pedir("/api/exportar/accesos.csv", { cookie: camila.cookie })).status, 403);

  const sinSesion = await pedir("/api/accesos");
  assert.equal(sinSesion.status, 401);
});

test("A.5.15 · la sesión expira por inactividad", async () => {
  const camila = await iniciarSesion("camila", "clave-camila-1");
  // Simulamos 16 minutos sin actividad.
  db.prepare("UPDATE sesiones SET ultima_accion = ?").run(Date.now() - 16 * 60 * 1000);
  const r = await pedir("/api/sesion/yo", { cookie: camila.cookie });
  assert.equal(r.status, 401);
});

test("A.8.24 · la contraseña nunca se guarda ni se devuelve en texto plano", async () => {
  const fila = db.prepare("SELECT hash_clave FROM usuarios WHERE usuario='camila'").get();
  assert.notEqual(fila.hash_clave, "clave-camila-1");
  assert.match(fila.hash_clave, /^\$2[aby]\$/);

  const dueno = await iniciarSesion("dueno", "clave-dueno-1");
  const lista = await pedir("/api/usuarios", { cookie: dueno.cookie });
  assert.ok(!lista.texto.includes("hash_clave"));
  assert.ok(!lista.texto.includes("$2"));
});

test("A.8.16 · el registro de accesos no se puede modificar ni borrar", () => {
  db.prepare("INSERT INTO registro_accesos (usuario_texto, evento) VALUES ('x','login')").run();
  assert.throws(() => db.prepare("UPDATE registro_accesos SET evento='otro'").run(), /no se puede modificar/);
  assert.throws(() => db.prepare("DELETE FROM registro_accesos").run(), /no se puede borrar/);
});

test("A.8.16 · los intentos fallidos quedan registrados y se bloquea tras 5", async () => {
  for (let i = 0; i < 5; i++) await iniciarSesion("camila", "mala-clave-" + i);
  const fallidos = db.prepare("SELECT COUNT(*) AS n FROM registro_accesos WHERE evento='login_fallido'").get().n;
  assert.ok(fallidos >= 5);

  const bloqueado = await iniciarSesion("camila", "clave-camila-1");
  assert.equal(bloqueado.status, 429);
});

test("Incidentes · un trabajador reporta y el dueño lo cierra con nota", async () => {
  const camila = await iniciarSesion("camila", "clave-camila-1");
  const nuevo = await pedir("/api/incidentes", {
    metodo: "POST", cookie: camila.cookie,
    cuerpo: { tipo: "phishing", severidad: "alta", descripcion: "Correo falso pidiendo datos de pago de un proveedor" },
  });
  assert.equal(nuevo.status, 201);

  // El trabajador no puede cerrarlo.
  const intento = await pedir(`/api/incidentes/${nuevo.json.id}`, {
    metodo: "PATCH", cookie: camila.cookie, cuerpo: { estado: "cerrado", nota_cierre: "listo" },
  });
  assert.equal(intento.status, 403);

  const dueno = await iniciarSesion("dueno", "clave-dueno-1");
  const sinNota = await pedir(`/api/incidentes/${nuevo.json.id}`, {
    metodo: "PATCH", cookie: dueno.cookie, cuerpo: { estado: "cerrado" },
  });
  assert.equal(sinNota.status, 400);

  const cierre = await pedir(`/api/incidentes/${nuevo.json.id}`, {
    metodo: "PATCH", cookie: dueno.cookie, cuerpo: { estado: "cerrado", nota_cierre: "Se bloqueó el remitente y se avisó al proveedor" },
  });
  assert.equal(cierre.status, 200);
});

test("Exportación · neutraliza fórmulas para que Excel no las ejecute", () => {
  const csv = aCsv(["a", "b"], [{ a: "=SUMA(1;2)", b: "texto normal" }, { a: "@cmd", b: 'con "comillas", y coma' }]);
  assert.ok(csv.includes("'=SUMA(1;2)"));
  assert.ok(csv.includes("'@cmd"));
  assert.ok(csv.includes('"con ""comillas"", y coma"'));
});


test("A.8.16 · editar cuenta conserva el identificador y el historial", async () => {
  const camila = await iniciarSesion("camila", "clave-camila-1");
  const dueno = await iniciarSesion("dueno", "clave-dueno-1");

  const id = db.prepare(
    "SELECT id FROM usuarios WHERE usuario = 'camila'"
  ).get().id;

  const historialAntes = db.prepare(
    "SELECT * FROM registro_accesos WHERE usuario_id = ?"
  ).all(id);

  const resultado = await pedir(`/api/usuarios/${id}`, {
    metodo: "PATCH",
    cookie: dueno.cookie,
    cuerpo: { nombre: "Camila Pérez" },
  });

  assert.equal(resultado.status, 200);

  const cuenta = db.prepare(
    "SELECT id, nombre FROM usuarios WHERE id = ?"
  ).get(id);

  assert.equal(cuenta.id, id);
  assert.equal(cuenta.nombre, "Camila Pérez");

  const historialDespues = db.prepare(
    "SELECT * FROM registro_accesos WHERE usuario_id = ?"
  ).all(id);

  assert.deepEqual(historialDespues, historialAntes);

  const sesion = await pedir("/api/sesion/yo", {
    cookie: camila.cookie,
  });

  assert.equal(sesion.status, 200);
});

test("A.5.17 · restablecer contraseña invalida las sesiones anteriores", async () => {
  const camila = await iniciarSesion("camila", "clave-camila-1");
  const dueno = await iniciarSesion("dueno", "clave-dueno-1");

  const id = db.prepare(
    "SELECT id FROM usuarios WHERE usuario = 'camila'"
  ).get().id;

  const resultado = await pedir(`/api/usuarios/${id}`, {
    metodo: "PATCH",
    cookie: dueno.cookie,
    cuerpo: {
      nombre: "Camila Soto",
      clave: "nueva-clave-segura-1",
    },
  });

  assert.equal(resultado.status, 200);

  const anterior = await pedir("/api/sesion/yo", {
    cookie: camila.cookie,
  });

  assert.equal(anterior.status, 401);
  
  assert.equal(
  anterior.json.error,
  "Tu contraseña fue restablecida. Vuelve a iniciar sesión."
  );

  const claveAnterior = await iniciarSesion(
    "camila",
    "clave-camila-1"
  );

  assert.equal(claveAnterior.status, 401);

  const claveNueva = await iniciarSesion(
    "camila",
    "nueva-clave-segura-1"
  );

  assert.equal(claveNueva.status, 200);
});

test("A.5.17 · restablecer contraseña invalida las sesiones anteriores", async () => {
  const camila = await iniciarSesion("camila", "clave-camila-1");
  const dueno = await iniciarSesion("dueno", "clave-dueno-1");

  const id = db.prepare(
    "SELECT id FROM usuarios WHERE usuario = 'camila'"
  ).get().id;

  const resultado = await pedir(`/api/usuarios/${id}`, {
    metodo: "PATCH",
    cookie: dueno.cookie,
    cuerpo: {
      nombre: "Camila Soto",
      clave: "nueva-clave-segura-1",
    },
  });

  assert.equal(resultado.status, 200);

  const anterior = await pedir("/api/sesion/yo", {
    cookie: camila.cookie,
  });

  assert.equal(anterior.status, 401);

  const claveAnterior = await iniciarSesion(
    "camila",
    "clave-camila-1"
  );

  assert.equal(claveAnterior.status, 401);

  const claveNueva = await iniciarSesion(
    "camila",
    "nueva-clave-segura-1"
  );

  assert.equal(claveNueva.status, 200);
});

test("A.5.15 · un trabajador no puede editar cuentas", async () => {
  const camila = await iniciarSesion("camila", "clave-camila-1");

  const id = db.prepare(
    "SELECT id FROM usuarios WHERE usuario = 'camila'"
  ).get().id;

  const resultado = await pedir(`/api/usuarios/${id}`, {
    metodo: "PATCH",
    cookie: camila.cookie,
    cuerpo: {
      nombre: "Nombre no autorizado",
    },
  });

  assert.equal(resultado.status, 403);

  const cuenta = db.prepare(
    "SELECT nombre FROM usuarios WHERE id = ?"
  ).get(id);

  assert.equal(cuenta.nombre, "Camila Soto");
});

test("A.5.17 · rechaza contraseñas que no cumplen los requisitos", async () => {
  const dueno = await iniciarSesion("dueno", "clave-dueno-1");

  const id = db.prepare(
    "SELECT id FROM usuarios WHERE usuario = 'camila'"
  ).get().id;

  const resultado = await pedir(`/api/usuarios/${id}`, {
    metodo: "PATCH",
    cookie: dueno.cookie,
    cuerpo: {
      nombre: "Camila Soto",
      clave: "123",
    },
  });

  assert.equal(resultado.status, 400);

  const original = await iniciarSesion(
    "camila",
    "clave-camila-1"
  );

  assert.equal(original.status, 200);
});

test("A.8.16 · la edición de cuentas queda registrada en auditoría", async () => {
  const dueno = await iniciarSesion("dueno", "clave-dueno-1");

  const id = db.prepare(
    "SELECT id FROM usuarios WHERE usuario = 'camila'"
  ).get().id;

  const duenoId = db.prepare(
    "SELECT id FROM usuarios WHERE usuario = 'dueno'"
  ).get().id;

  const resultado = await pedir(`/api/usuarios/${id}`, {
    metodo: "PATCH",
    cookie: dueno.cookie,
    cuerpo: {
      nombre: "Camila Actualizada",
      clave: "nueva-clave-segura-1",
    },
  });

  assert.equal(resultado.status, 200);

  const registro = db.prepare(
    `SELECT usuario_id, usuario_texto, evento, detalle
     FROM registro_accesos
     WHERE evento = 'cuenta_editada'
     ORDER BY id DESC
     LIMIT 1`
  ).get();

  assert.ok(registro);
  assert.equal(registro.usuario_id, duenoId);
  assert.equal(registro.usuario_texto, "dueno");
  assert.ok(registro.detalle.includes("camila"));
  assert.ok(!registro.detalle.includes("nueva-clave-segura-1"));
});

test("A.5.15 · reactivar una cuenta no recupera sesiones revocadas", async () => {
  const camila = await iniciarSesion(
    "camila", "clave-camila-1"
  );

  const dueno = await iniciarSesion(
    "dueno", "clave-dueno-1"
  );

  const id = db.prepare(
    "SELECT id FROM usuarios WHERE usuario = 'camila'"
  ).get().id;

  const revocacion = await pedir(
    `/api/usuarios/${id}/revocar`,
    {
      metodo: "POST",
      cuerpo: { motivo: "Prueba de seguridad" },
      cookie: dueno.cookie,
    }
  );

  assert.equal(revocacion.status, 200);

  const reactivacion = await pedir(
    `/api/usuarios/${id}/reactivar`,
    {
      metodo: "POST",
      cookie: dueno.cookie,
    }
  );

  assert.equal(reactivacion.status, 200);

  const anterior = await pedir("/api/sesion/yo", {
    cookie: camila.cookie,
  });

  assert.equal(anterior.status, 401);

  const nueva = await iniciarSesion(
    "camila", "clave-camila-1"
  );

  assert.equal(nueva.status, 200);
});