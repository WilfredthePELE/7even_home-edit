# Local web preview

The user requested local-only access. No public tunnel was opened.

- User marketplace: http://localhost:3019/
- User sign-in: http://localhost:3019/login
- Host sign-in: http://localhost:3019/host/login
- Admin sign-in: http://localhost:3019/admin/login

Use existing accounts with the appropriate roles. This is the real web application connected to the configured Supabase project, not a fixture/demo backend. No account passwords were changed and no role checks were bypassed.

The preview process uses HOST=127.0.0.1 and PORT=3019. The links work on this computer while that process is running. To restart from this project directory in PowerShell:

    $env:HOST='127.0.0.1'
    $env:PORT='3019'
    $env:NODE_ENV='production'
    node dist/server.mjs

Checked: three HTML entry points render; live listings return data; health responds; unauthenticated host/admin API calls return 401; environment/source-file paths return the app fallback rather than source files. No public exposure was performed.

Full live checkout remains blocked. The live booking quote returns 503; booking migrations described in README.md need to be applied with database access. STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET are missing. Configure credentials locally rather than putting them in chat. Presence of Supabase credentials does not establish that every write/storage/payment flow has been verified.

See CAMERA_REPORT.md and ENGINEERING_REPORT.md for validation scope and other integration/release limitations.
