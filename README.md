# Hepta — MVP

Sistema de gestión de accesos e incidentes de seguridad para ferreterías y pymes
de venta al detalle. Cada trabajador entra con su **propia cuenta** (se acabó la
clave compartida), cada acceso queda registrado, los incidentes se reportan y se
siguen hasta cerrarse, y el dueño puede **revocar un acceso al instante**.

## Cómo ejecutarlo

Requisito: **Node.js 22.13 o superior** (revisa con `node -v`; la versión LTS de
nodejs.org sirve). No hay que instalar ninguna base de datos ni compilar nada:
usa el SQLite que ya trae Node y el archivo `hepta.db` se crea solo.

```
npm run instalar
npm run construir
npm run sembrar
npm run iniciar
```

Luego abre **http://localhost:3001**.

`npm run sembrar` crea la cuenta del dueño (usuario `dueno`) y **muestra su
contraseña una sola vez en pantalla**. Si prefieres elegirla tú, crea un archivo
`server/.env` copiando `server/.env.example` y completa `ADMIN_PASSWORD`.

Para probar los controles de seguridad:

```
npm test
```

### Modo desarrollo (opcional)

En dos terminales: `npm run dev:server` y `npm run dev:client`. El cliente queda
en http://localhost:5173 y reenvía `/api` al servidor.

## Cómo probarlo en 3 minutos

1. Entra como `dueno` → **Cuentas** → crea dos trabajadores (ej. `camila`, `jorge`).
2. Abre una ventana privada, entra como `camila`, pulsa **Entrar** en un módulo y
   reporta un incidente.
3. Como dueño: **Accesos** muestra quién entró y cuándo; **Incidentes** permite
   revisarlo y cerrarlo con una nota; **Panel** muestra los indicadores.
4. Como dueño: **Cuentas → Revocar acceso** a `camila`. En la ventana de `camila`,
   cualquier acción siguiente la devuelve al login con "Acceso revocado".
5. **Accesos → Descargar CSV** exporta el registro.

## Controles de seguridad implementados

Trazan directo a la Declaración de Aplicabilidad de la propuesta (ISO/IEC 27001:2022).
Cada fila indica dónde vive el control y qué prueba lo verifica (`server/test/controles.test.js`).

| Control | Qué hace el sistema | Dónde | Prueba |
|---|---|---|---|
| A.5.15 Control de acceso | El rol se valida **en el servidor** en cada solicitud; ocultar un botón no protege nada. La sesión expira a los 15 min sin actividad. | `server/src/auth.js` | "el rol se valida en el servidor" · "la sesión expira por inactividad" |
| A.5.17 Información de autenticación | Cuenta individual por trabajador; la revocación corta las sesiones abiertas de inmediato y bloquea nuevos ingresos. | `server/src/rutas/usuarios.js` | "el acceso revocado deja de responder de inmediato" |
| A.8.24 Criptografía | Contraseñas con bcrypt (costo 12), nunca en texto plano ni devueltas por la API. Cookie de sesión `HttpOnly` + `SameSite=Strict`. | `server/src/auth.js` | "la contraseña nunca se guarda ni se devuelve en texto plano" |
| A.8.16 Monitoreo | Registro de accesos solo-agregar (triggers bloquean UPDATE/DELETE). Se registran intentos fallidos y bloqueo tras 5 fallos. | `server/src/db.js` | "el registro de accesos no se puede modificar" · "los intentos fallidos quedan registrados" |
| A.8.12 Prevención de fuga | La API nunca expone `hash_clave`. El CSV neutraliza celdas que Excel ejecutaría como fórmula. | `server/src/rutas/exportar.js` | "neutraliza fórmulas" |
| A.8.8 Vulnerabilidades técnicas | `npm run audit` revisa las dependencias. | — | ver abajo |

**Riesgo aceptado (A.8.8).** `npm audit` reporta 3 avisos moderados en el cliente,
todos dentro de `tailwindcss` 3 (herramienta de compilación que no corre en el
local; el aviso afecta el análisis de selectores CSS no confiables, que no ocurre
aquí). Corregirlo exige migrar a Tailwind 4, con cambios incompatibles, y se
posterga. El servidor, que sí corre en producción, tiene 0 vulnerabilidades.

## Definition of Done (de la propuesta)

- [x] Contraseñas nunca almacenadas ni mostradas en texto plano.
- [x] Cada acceso relevante queda registrado en el log de auditoría.
- [x] Sin credenciales hardcodeadas: la contraseña inicial se genera al azar o viene de `.env` (que no se versiona).
- [x] Funcionalidad probada: 9 pruebas automatizadas.

## Qué NO hace este MVP (alcance declarado)

- No se integra con el sistema de caja ni con WhatsApp Business reales: los
  "módulos" registran el acceso, no abren esos sistemas.
- No recupera contraseñas por correo o SMS: si un trabajador la olvida, el dueño
  revoca la cuenta y crea una nueva.
- No hace análisis forense de incidentes pasados: registra hacia adelante.
- Limitaciones conocidas: el bloqueo por intentos fallidos vive en memoria (se
  reinicia con el servidor) y el servidor está pensado para un solo local.

## Estructura

```
server/   API Express + SQLite (auth, usuarios, accesos, incidentes, exportación)
client/   Interfaz React + Vite + Tailwind
```

## Uso de herramientas de IA

Se usó un asistente de IA para generar el primer borrador del código del
servidor, del cliente y de las pruebas, a partir de los requisitos y controles
definidos en la propuesta. El diseño de seguridad (qué controles aplicar y por
qué), la revisión del código y la ejecución de las pruebas fueron del autor. Una
prueba de extremo a extremo con el servidor real detectó y corrigió un error de
rutas de Express 5 que las pruebas unitarias no cubrían, y clonar el repositorio
limpio reveló que la dependencia `better-sqlite3` obligaba a compilar código nativo
al instalar; se reemplazó por el SQLite integrado de Node para que la instalación
no dependa de herramientas de compilación.
