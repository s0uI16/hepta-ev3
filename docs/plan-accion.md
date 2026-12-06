# Plan de acción propuesto

Fechas propuestas, no compromisos confirmados. Ningún riesgo se declara aceptado por el dueño.

| ID | Clasificación | Causa | Acción | Responsable | Fecha | Cierre |
|---|---|---|---|---|---|---|
| H01 | NC menor / A.8.24 | HTTP local sin TLS | Configurar proxy TLS, cookie Secure y trust proxy restringido si aplica | Desarrollador | 15-12-2026 | HTTPS y cookie Secure verificadas; HTTP redirige |
| H02 | Observación / A.8.12 | Sin política explícita de caché API; captura con token | Eliminar captura pública, invalidar sesión, aplicar no-store y revisar almacenamiento | Desarrollador | 07-12-2026 | Captura redactada y cabeceras sin secretos |
| H03 | Observación / A.8.29 | Cobertura manual y métricas incompletas | Medir 360/768/1280, LCP/CLS, simular red y 500; repetir lint/build/test | Desarrollador | 07-12-2026 | Matriz completa con fecha y hash |
| H04 | Oportunidad / A.8.8 | Revisión de dependencias puntual | Programar revisión periódica y responsable | Desarrollador y dueño | 15-12-2026 | Registro de nueva revisión y tratamiento |
| H05 | Observación / A.5.15 | Max-Age fijo y 401 inicial excluido del callback | Probar pérdida de cookie con sesión abierta; distinguir inicio de sesión de sesión perdida | Desarrollador | 15-12-2026 | Regresión de expiración en navegador aprobada |
| H06 | Observación / A.8.29 | README E2, prueba duplicada, evidencias de versiones diferentes | Actualizar README, diferenciar/eliminar duplicado y ejecutar desde copia limpia | Desarrollador | 07-12-2026 | Instalación limpia y resultados del mismo commit |
| H07 | Observación / gobierno | Sin actas, encuesta ni aceptación de riesgo verificables | Solicitar validación de dueño o sustituto y registrar limitaciones | Desarrollador y dueño | 07-12-2026 | Acta real o declaración de pendiente; aceptación explícita |

Riesgo residual: interceptación de sesión fuera de localhost (C/I, probabilidad alta si se expone HTTP); exposición por caché o captura (C, media); pérdida de acceso por expiración (D, media); pérdida de BD (D/I, media, respaldos pendientes). El dueño debe aceptar por escrito cualquier riesgo residual tras revisar las medidas; no desplegar en red pública antes de TLS.
