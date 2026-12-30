# Liga Profesional de Peñas 2027

Plataforma para gestionar las peñas, las juntadas, las asistencias, los puntajes oficiales y las dos divisiones de la LPDP.

## Stack

- Next.js 15 + React 19 + TypeScript
- Tailwind CSS 4
- Supabase (Postgres, Auth y Storage)
- Vercel (hosting y deployments)
- GitHub Actions (ESLint y TypeScript)

## Funcionalidades

- Registro e ingreso con DNI y contraseña; el DNI se almacena como hash.
- Correo privado de recuperación con verificación y enlaces de un solo uso.
- Identidad de cada peña: nombre, apodo, escudo, colores y lema.
- Calendario de juntadas y administración de eventos.
- Registro de asistencia y bonus de cocina con cálculo de puntos en la base de datos.
- Tablas oficiales de Primera A y B Nacional.
- Roles administrativos; solo el superadministrador puede designar administradores y cerrar torneos.
- Cierre de Apertura y Clausura con tres ascensos y tres descensos, guardando el historial de movimientos.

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
- `LPDP_REGISTRATION_TEST_EMAIL`

## Migraciones de Supabase

Las migraciones están en `supabase/migrations` y deben ejecutarse en orden sobre el proyecto correcto.

La migración `202612300004_tournament_closure_and_division_movements.sql` crea el registro de cierres y movimientos, y la función transaccional que aplica los tres ascensos y tres descensos. **Debe estar aplicada en Supabase antes de utilizar el botón de cierre de torneo.**

El cierre solo puede ejecutarlo un superadministrador, después de la fecha final del torneo, con al menos tres equipos activos en cada división. Cada torneo se puede cerrar una sola vez.

## Validaciones

GitHub Actions ejecuta:

- `npm run lint`
- `npx tsc --noEmit`

## Desarrollo y publicación

Los cambios se guardan en la rama `main`. Un commit no significa que la versión de producción ya esté publicada: Vercel debe completar un deployment exitoso.
