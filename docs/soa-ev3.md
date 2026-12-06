# Declaración de aplicabilidad — EV3 (propuesta)

| Control | Aplica | Justificación y criterio |
|---|---|---|
| A.5.15 | Sí | Roles verificados en servidor y control de sesiones. |
| A.5.17 | Sí | Cuentas individuales y revocación de credenciales/sesiones. |
| A.8.24 | Sí | Hash de contraseñas y HTTPS obligatorio en tránsito; no reducir criterio por ejecutar localmente. |
| A.8.12 | Sí | No exponer secretos ni datos completos de clientes en registros o reportes. |
| A.8.16 | Sí | Registro inmutable y monitoreo de accesos e incidentes. |
| A.8.8 | Sí | Revisar dependencias y tratar vulnerabilidades. |
| A.8.29 | Sí | Pruebas de seguridad en desarrollo y aceptación, trazadas y reproducibles. |
| A.7.4 | No | Seguridad física a cargo del dueño, fuera del alcance del software. |

Exclusión de frontera A.8.12: el enmascaramiento de datos de clientes no se implementa porque Hepta no integra sistemas de caja ni administra fichas de clientes. Se mantiene aplicable A.8.12 para los datos que sí procesa. Evitar introducir datos personales en campos libres; verificar esta limitación en auditoría.
