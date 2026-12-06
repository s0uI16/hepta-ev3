# Plan de pruebas EV3 — Hepta

Estado: propuesta previa a ejecución; ningún resultado se declara medido. Versionar antes de ejecutar.

## Trazabilidad E1
Los identificadores siguientes se asignan en EV3 a los compromisos textuales de E1 (no se presentan como códigos históricos).

- RF01: cuentas individuales, crear, editar, desactivar.
- RF02: historial de accesos.
- RF03: reporte y seguimiento de incidentes.
- RF04: revocación confirmada; meta ≤5 minutos.
- RF05: reporte exportable.
- RNF01: autorización en servidor y protección de autenticación.
- RNF02: hash, HTTPS y no exposición de datos.
- RNF03: uso accesible por el dueño (criterios medibles ampliados por EV3).
- RNF04: auditoría de dependencias.
- RNF05: Definition of Done y documentación reproducible (ampliada por EV3).

## Casos

| ID | Origen | Tipo | Control | Datos | Pasos | Esperado |
|---|---|---|---|---|---|---|
| CP01 | RF01 | Integración | A.5.17 | Dos cuentas ficticias | Ingresar con cada cuenta | Identidades distintas |
| CP02 | RF04 | Seguridad | A.5.15 / A.5.17 | Dueño y trabajador con sesión | Revocar con motivo; repetir petición del trabajador | 401 y mensaje claro; nuevo login rechazado |
| CP03 | RF01 | Seguridad | A.5.15 | Trabajador autenticado | Solicitar GET /api/usuarios | 403 |
| CP04 | RNF01 | Integración | A.5.15 | Sesión con última acción anterior al límite | Consultar API protegida | 401 por expiración |
| CP05 | RNF02 | Seguridad | A.8.24 | Cuenta ficticia | Inspeccionar BD y respuesta API | Hash bcrypt; ningún hash en respuesta |
| CP06 | RF02 | Integración | A.8.16 | Registro existente | Intentar UPDATE y DELETE | Ambas operaciones rechazadas |
| CP07 | RNF01 | Seguridad | A.8.16 | Usuario ficticio | Realizar cinco intentos inválidos y repetir | Registro y bloqueo temporal |
| CP08 | RF03 | Integración | A.8.16 | Incidente ficticio | Reportar como trabajador; cerrar con nota como dueño | Estado cerrado y registro |
| CP09 | RF05 | Unitaria | A.8.12 | Cadena que comienza con = | Ejecutar función de neutralización CSV | Fórmula neutralizada |
| CP10 | RF01 | Integración | A.5.17 | Trabajador con historial y sesión | Editar nombre y restablecer clave; consultar historial y sesión | Mismo ID e historial; sesión anterior inválida |
| CP11 | RF04 | Manual | A.5.15 | Teléfono 360 px y dos sesiones | Cronometrar desde solicitud hasta confirmación y rechazo en otra sesión | ≤ 300 s; máximo 3 acciones de navegación/confirmación, registrar entrada de motivo por separado |
| CP12 | RNF03 | Responsiva | A.8.29 | Build de producción | Recorrer todas las vistas a 360, 768 y 1280 px | Sin desborde del cuerpo; navegación ≤ 2 toques; controles ≥ 44 px |
| CP13 | RNF03 | Accesibilidad | A.8.29 | Build de producción | Ejecutar Lighthouse móvil | Accesibilidad y buenas prácticas ≥90; rendimiento ≥80; registrar LCP y CLS |
| CP14 | RNF02 | Seguridad | A.8.24 / A.8.12 | DevTools en producción local | Inspeccionar cookies, red, almacenamiento y cabeceras | Sin claves persistidas en almacenamiento cliente; HttpOnly; HTTPS y Secure requeridos para conformidad |
| CP15 | RNF04 | Seguridad | A.8.8 | Dependencias instaladas | Ejecutar npm audit | Registrar avisos y tratar cada alto/crítico |
| CP16 | RNF03 | Manual | A.8.29 | API detenida, respuestas 500 y listas vacías | Abrir vistas con datos y simular estados | Carga, error comprensible y vacío visibles |
| CP17 | RNF05 | Manual | A.8.29 | Carpeta limpia | Instalar, construir, sembrar e iniciar siguiendo README | Sin ajustes no documentados |

## Registro de ejecución
Por caso: fecha, commit, entorno, dispositivo/ancho, resultado observado, estado, evidencia y hallazgo si falla. Guardar capturas sin credenciales en docs/evidencias/. No ajustar criterios después de observar resultados.
