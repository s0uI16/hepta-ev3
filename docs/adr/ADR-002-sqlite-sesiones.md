# ADR-002 — SQLite y sesiones en tabla

Estado: propuesta de documentación retrospectiva de la decisión implementada en E2; revisar por el autor.

Contexto: ferretería de 4–8 trabajadores, un local y presupuesto limitado. Riesgo no tolerable: ex trabajador que conserva acceso. Se necesita invalidación inmediata en la próxima solicitud.

Decisión: Express 5, SQLite integrado en Node y tokens aleatorios opacos almacenados en tabla sesiones, enviados en cookie HttpOnly/SameSite. El middleware consulta sesión y usuario en cada petición. La revocación desactiva la cuenta y elimina sus sesiones en una transacción.

Alternativas: JWT sin estado permite verificar localmente pero un token emitido sigue válido hasta expirar salvo lista de revocación u otra consulta de estado; eso no satisface por sí solo el requisito inmediato. PostgreSQL facilita concurrencia y separación de servicios, a cambio de mayor infraestructura y migración. SQLite reduce la complejidad de instalación para un local.

Consecuencias: consulta a BD por petición, necesidad de respaldar y proteger el archivo, limitaciones de concurrencia y escalado. La eliminación de una sesión causa 401 (no hay autenticación válida), mientras 403 corresponde a usuario autenticado sin permiso. HTTPS y Secure siguen siendo requisitos de producción independientes de esta decisión.

Evidencia de implementación: server/src/db.js, auth.js, rutas/usuarios.js y server/test/controles.test.js. Verificar en EV3 antes de afirmar conformidad.
