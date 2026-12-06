# Hepta — EV3

MVP de gestión de accesos e incidentes para una ferretería de 4–8 trabajadores. Los módulos caja, pedidos y WhatsApp Business son simulados; no se conectan a servicios reales.

## Requisitos e instalación

Node.js 24.x, pnpm 12.26.0, Git. Entorno registrado: Windows 11, Node 24.21.0. Instalar pnpm si falta con `npm install -g pnpm@12.26.0`. Desde la raíz de una copia limpia:

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd construir
pnpm.cmd sembrar
pnpm.cmd iniciar
```

Abrir http://localhost:3001. Express sirve el build y la API desde el mismo origen. En Linux/macOS sustituir `pnpm.cmd` por `pnpm`. El seed crea `dueno` y muestra la contraseña inicial una vez; guardar localmente, nunca en Git. No volver a sembrar una BD con información necesaria sin respaldo. Configuración opcional: copiar `server/.env.example` a `server/.env`; PORT, SESSION_MINUTES, ADMIN_PASSWORD. El proxy de desarrollo usa 3001; si se cambia, ajustar proxy. No publicar `.env` ni BD.

## Desarrollo y pruebas

En dos terminales: `pnpm.cmd dev:server` y `pnpm.cmd dev:client`; abrir http://localhost:5173. Para producción local usar `pnpm.cmd construir` y `pnpm.cmd iniciar`, no el servidor dev.

```powershell
pnpm.cmd lint
pnpm.cmd test
pnpm.cmd audit
```

Último registro disponible: 0 advertencias/errores, 16 ejecuciones aprobadas (15 casos distintos por duplicado), sin avisos conocidos. Revocación manual: 160 s, 3 toques. Lighthouse: 84/100/100. No se ha reproducido una instalación limpia de esta revisión documental ni se declara verificado el tag final.

## Demostración

Como dueño crear trabajador; en ventana privada iniciar sesión como trabajador, registrar acceso a módulo y reportar incidente. Como dueño consultar Accesos, editar nombre o restablecer clave (conserva ID e historial), cerrar incidente con nota y revocar desde Panel indicando motivo. La próxima solicitud del trabajador devuelve 401; reactivar no recupera sesiones antiguas. Exportar CSV desde Accesos o Incidentes.

## Seguridad y límites

bcrypt costo 12; cookie HttpOnly y SameSite=Strict; roles verificados por API; sesión consultada en SQLite; registro con triggers; CSV neutraliza fórmulas; Helmet. HTTP local y cookie sin Secure: no desplegar fuera del equipo sin TLS. Tokens activos en BD, proteger archivo y respaldos. Bloqueos de login en memoria; Max-Age de cookie no se renueva. No hay recuperación por correo, integración real de módulos ni datos de clientes. No se ofrece Docker. Falta prueba exhaustiva de resoluciones, LCP/CLS, validación independiente y aceptación del dueño.

## Documentación

`docs/plan-pruebas/`, `docs/soa-ev3.md`, `docs/adr/`, `docs/evidencias/`, `docs/autoauditoria.md`, `docs/plan-accion.md`, `docs/registro-cambios.md` y `docs/anexo-ev3.html`. Abrir anexo sin conexión. No compartir capturas con tokens.

## Uso de IA

Se utilizó ChatGPT para borradores de código, pruebas, depuración y documentación. El estudiante ejecutó los comandos, registró resultados y revisó los cambios. La asistencia no reemplaza validación del dueño ni pruebas faltantes. Autor Git registrado: Hepta Dev; identificarlo correctamente para entregas futuras sin reescribir historia.
