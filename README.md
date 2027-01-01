# Liga Profesional de Peñas 2027

Plataforma para gestionar las peñas, las juntadas, las asistencias, los puntajes oficiales y las dos divisiones de la LPDP.

## Stack

- Next.js 15 + React 19 + TypeScript
- Tailwind CSS 4
- Supabase (Postgres, Auth y Storage)
- Vercel (hosting y deployments)
- GitHub Actions (ESLint, TypeScript y compilación de producción)

## Funcionalidades

- Registro e ingreso con DNI y contraseña; el DNI se almacena como hash.
- Correo privado de recuperación con verificación, reenvío de enlaces y recuperación de contraseña con enlaces de un solo uso.
- Identidad de cada peña: nombre, apodo, escudo, colores y lema, editable desde «Mi equipo».
- Calendario de juntadas y administración de eventos.
- Registro de asistencia y bonus de cocina con cálculo de puntos en la base de datos.
- Tablas oficiales de Primera A y B Nacional.
- Roles administrativos; solo el superadministrador puede designar administradores y cerrar torneos, con auditoría de cambios.
- Cierre de Apertura y Clausura con tres ascensos y tres descensos, guardando el historial de movimientos y mostrándolo en el archivo oficial de la portada.

## Variables de entorno

Configurar en Vercel (nunca guardar valores secretos en GitHub):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `DNI_AUTH_SECRET`
- `NEXT_PUBLIC_SITE_URL`
- `GMAIL_USER`
- `GMAIL_APP_PASSWORD`
- `LPDP_REGISTRATION_ENABLED`

## Migraciones de Supabase

Las migraciones están en `supabase/migrations` y deben ejecutarse en orden sobre el proyecto correcto.

- `202612300001_account_email_recovery.sql`: campos privados de recuperación de cuenta y tokens de verificación.
- `202612300002_auth_rate_limits.sql`: límites de intentos para proteger el acceso y la recuperación.
- `202612300003_attendance_scoring_integrity.sql`: cálculo de puntos en base de datos y unicidad por juntada/peña.
- `202612300004_tournament_closure_and_division_movements.sql`: cierre de torneos, historial de movimientos y función de ascensos/descensos.
- `202701010001_align_absent_attendance_status.sql`: unifica el estado de inasistencia con el esquema existente.
- `202701010002_team_crest_customization.sql`: guarda las opciones del diseñador de escudos.
- `202701010003_unique_recovery_email.sql`: impide reutilizar un correo de recuperación en más de una cuenta.
- `202701010004_restrict_attendance_reads.sql`: impide leer notas y metadatos de asistencias directamente desde el acceso público; la tabla oficial se sirve mediante la API.
- `202701010005_lock_attendance_points.sql`: impide modificar puntos manualmente o borrar asistencias desde clientes autenticados.
- `202701010006_protect_audit_and_movement_history.sql`: protege los registros de auditoría y los movimientos históricos contra modificaciones y borrados.
- `202701010007_server_only_attendance_access.sql`: reserva el acceso a asistencias para las APIs auditadas del servidor.
- `202701010008_policy_cleanup_and_admin_rpc_access.sql`: elimina políticas duplicadas y restringe las funciones administrativas.
- `202701010009_restore_public_and_admin_read_policies.sql`: conserva la lectura pública prevista y la gestión de administradores.
- `202701010010_separate_public_reads_from_admin_writes.sql`: separa las políticas de lectura de las de escritura para reducir solapamientos.
- `202701010011_index_foreign_keys.sql`: agrega índices para las relaciones usadas por consultas y mantenimiento.
- `202701010014_restrict_unused_superadmin_helper.sql`: limita una función administrativa no utilizada al rol interno del servidor.

El registro queda disponible para todos cuando `LPDP_REGISTRATION_ENABLED=true`. Cada participante crea su cuenta con DNI y contraseña, verifica su correo privado y diseña su peña. La aplicación no requiere una dirección de correo de prueba.

El cierre solo puede ejecutarlo un superadministrador, después de la fecha final del torneo, con al menos tres equipos activos en cada división. Cada torneo se puede cerrar una sola vez.

## Validaciones

GitHub Actions ejecuta:

- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`

## Desarrollo y publicación

Los cambios se guardan en la rama `main`. Un commit no significa que la versión de producción ya esté publicada: Vercel debe completar un deployment exitoso.
