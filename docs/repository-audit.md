# Repository audit and restructuring

Audited commit: `eb74b34` of <https://github.com/Mayank-Ninawe/chemnox-cm>, 31 December 2026. It contains 3,815 tracked files.

## 1. What the repository contains

| Component | Type | Files | Stack |
|---|---|---|---|
| Laravel root (`app`, `bootstrap`, `config`, `database`, `lang`, `public`, `resources`, `routes`, `storage`, `tests`) | Backend shell and web root | about 340 | PHP 8.3, Laravel 12, Composer |
| `packages/Webkul` (48 packages) | Web app, API and business logic | 3,403 | Bagisto 2.4, Blade, Vue 3, Tailwind 3, Vite 5, Playwright |
| `mobile-app` | Android and iOS app | 42 | Expo SDK 56, React Native 0.85, React 19, TypeScript 6 |
| `docker`, `docker-compose.yml` | Infrastructure | 11 | Ubuntu image, Nginx, Supervisor, Laravel Sail |
| Root documents | Docs | 9 | Mostly from the original Bagisto project |

The backend is **one application**. The storefront, admin panel, dealer portal and mobile API share the same packages, models, configuration and database.

### Runtime needs

| Need | Found in | Notes |
|---|---|---|
| MySQL 8 | `config/database.php` | Required |
| Redis | `config/cache.php`, `config/queue.php` | Optional in code; the Docker stack uses it for cache, sessions and queue |
| Queue worker | 18 classes that use `ShouldQueue` | Product imports, price and stock indexes, catalogue rules, mail, sitemaps |
| Scheduler | `routes/console.php` | Reminders at 09:00, Dollar Connect stock sync every 30 minutes |
| Outside services | `app/Services`, `app/Console/Commands` | dollarconnect.in (needs an API key), chemnox.in WooCommerce API |
| Elasticsearch | `config/elasticsearch.php` | Optional; the default search uses MySQL |

Ports: 8080 website (Nginx), 9000 PHP-FPM and 3306/6379 for databases (internal only), 8081 Expo development server. Every backend setting is listed in the root `.env.example`; the mobile app has one, `EXPO_PUBLIC_API_BASE_URL`.

Entry points: `public/index.php` (web), `artisan` (commands), `mobile-app/index.ts` (mobile).

## 2. Problems found

| Severity | Problem | Result |
|---|---|---|
| High | `docker/production/Dockerfile` cloned the original Bagisto from GitHub, so its image **contained none of the Chemnox code** | Fixed |
| High | `docker-compose.yml` built from `vendor/laravel/sail`, but Sail is not in `composer.json`, so it could not start | Fixed |
| High | `mobile-app/DEPLOYMENT.md` contained an admin email and password | Removed, but still in Git history. **Change that password** |
| High | A new install gets the public login `admin@example.com` / `admin123` | Docker setup replaces it with the login in `.env` |
| Medium | The old image ran MySQL, PHP and Nginx in one container, managed by root, with password `bagisto` | Fixed |
| Medium | After installation, the app sends the admin name, email and domain to `updates.bagisto.com` | Not triggered by the Docker setup. The code is unchanged |
| Medium | No worker or scheduler was defined, so stock sync and reminders would never run | Fixed |
| Medium | The old Nginx rule returned 404 for every resized product image (`/cache/...`) not on disk | Fixed |
| Medium | The old Nginx `error_page 404 /index.php` rule answered 200 with a web page for missing static files | Fixed; they now return 404 |
| Medium | No JavaScript lockfiles; `.gitignore` blocked them | Fixed for mobile, Admin, Shop and Installer |
| Medium | Elasticsearch server 7.17 was paired with a version 8 PHP client | Not included; optional and off by default |
| Low | `Attendance.zip`: an older copy of the Attendance package. Its only extra entries were empty folders | Removed |
| Low | Four macOS `.DS_Store` files | Removed |
| Low | Built CSS and JavaScript are committed in `public/themes` | Kept, because a server without Node needs them. Docker rebuilds them |
| Low | `CLAUDE.md` describes GitHub Actions, but there is no `.github` folder | Open |
| Low | 10 packages have no `composer.json`, and 28 have no tests | Open |
| Low | Sample product images are repeated in the Installer package | Kept; the sample data refers to each path |

No API keys or private keys were found in the current files.

## 3. Structure

Before:

```text
.
|-- app/ bootstrap/ config/ database/ lang/      Laravel
|-- packages/ public/ resources/ routes/         Laravel
|-- storage/ tests/ artisan composer.*           Laravel
|-- package.json phpunit.xml pint.json vite.config.js
|-- mobile-app/                                  Expo app
|-- docker/production/                           single-container image
|-- docker-compose.yml                           Laravel Sail
`-- README, CHANGELOG, UPGRADE, SECURITY ...     Bagisto documents
```

After:

```text
.
|-- apps/
|   |-- backend/          complete Laravel application
|   `-- mobile/           Expo app
|-- infra/docker/
|   |-- backend/          Dockerfile, start scripts, PHP settings
|   `-- nginx/            web server settings
|-- docs/
|   |-- bagisto/          original Bagisto documents
|   |-- mobile-deployment.md
|   `-- repository-audit.md
|-- scripts/              creates .env with random secrets
|-- docker-compose.yml
|-- docker-compose.dev.yml
|-- .env.example
`-- README.md
```

### Why it is not split further

- **No separate `apps/web` and `services/api`.** The API is one package, `MobileApi`, which uses the models of the others. Splitting it would mean copying code or rewriting the application.
- **No `services/worker`.** The worker and scheduler run the same code, so they are extra containers of the same image.
- **No `apps/android` or `apps/ios`.** Expo generates them, and the project ignores them in Git.
- **No root `packages`, `config` or `tests`.** Composer, Laravel, PHPUnit and Vite expect these inside the Laravel folder, and the mobile app shares no code with them. Moving Laravel as one unit kept its internal paths valid.
- **No `infra/k8s`.** Nothing here uses Kubernetes.

## 4. Docker design

| Service | Image | Port | Data | Purpose |
|---|---|---|---|---|
| `web` | `nginx-unprivileged:1.31.7-alpine` | 8080 | `storage` (read-only) | Static files and proxy |
| `app` | `php:8.3.38-fpm-bookworm` | 9000, internal | `storage` | Website and API |
| `worker` | same as `app` | none | `storage` | `queue:work` |
| `scheduler` | same as `app` | none | `storage` | `schedule:work` |
| `setup` | same as `app` | none | `storage` | Migrations and first-time data, then exits |
| `mysql` | `mysql:8.0.46` | internal | `mysql` | Database |
| `redis` | `redis:7.4.12-alpine` | internal | `redis` | Cache, sessions, queue |

- Build stages: PHP base, Composer dependencies, Node assets, then `app`, `web` and `dev`.
- The PHP and Nginx containers run as non-root users. MySQL and Redis use their official images, which drop root themselves.
- MySQL and Redis are on an internal network and are not published.
- `setup` never seeds a database that already has an admin, because the seeders delete existing rows.
- The mobile app is not built in Docker; Expo uses EAS or Android Studio.

## 5. Changes

Commit `5a4a754` contains every moved, added, changed and deleted file.

| Change | Reason |
|---|---|
| Laravel files moved to `apps/backend` | Separates the backend from the mobile app |
| `mobile-app` moved to `apps/mobile` | Same |
| Bagisto documents moved to `docs/bagisto` | They describe the original product |
| `DEPLOYMENT.md` moved to `docs/mobile-deployment.md` | Paths updated; login and personal folder names removed |
| Dockerfile, entrypoint, Nginx and PHP settings moved to `infra/docker` and rewritten | See section 2 |
| `build-install.sh`, `mysql-init.sql`, `supervisord.conf` and the old Docker README deleted | Only used by the single-container image |
| Compose files, `.env.example`, `scripts/` and READMEs added | New stack |
| `AGENTS.md`, `CLAUDE.md` and `.gitignore` files updated | New paths; lockfiles are now tracked |

No PHP, Blade or TypeScript application code was changed.

## 6. Test results

Tested on 30-31 December 2026 with Docker in WSL.

| Check | Result |
|---|---|
| Image builds | Passed. Backend 1.25 GB, web 156 MB |
| Production stack: website, admin, dealer login, API, images, 404 pages | Passed |
| Public default admin login | Rejected (401) |
| Queue job handled by `worker` | Passed |
| Data and uploads after `down` and `up` | Kept; not seeded again |
| Development stack with mail inbox | Passed, but slow from a Windows drive (15 to 58 seconds per page) |
| `init-env.ps1` and `init-env.sh` | Passed; neither overwrites an existing `.env` |
| Mobile `npm ci` and type check | Passed |
| Backend tests from `apps/backend`: MobileApi, Attendance, TaskManagement | 102 passed, 2 failed |

The two failures are order sync tests in `SecurityAndStorageTest.php`. They fail the same way in a copy with the old folder structure. The test suites of the other packages were not run.

## 7. Assumptions

- The fork `Mayank-Ninawe/chemnox-cm` is the right source. It is one commit ahead of `mnkkal/chemnox-cm`.
- Currency defaults to INR and the time zone to Asia/Kolkata in Docker.
- HTTPS is handled by a proxy or load balancer in front of `web`.

## 8. Decisions for you

1. **Live server.** The deployment guide uses `https://chemnox.in/new/public`. After merging, the Laravel root becomes `apps/backend`, so a server that runs `git pull` must have its web root changed first.
2. **Password.** Change the admin password that was in the deployment guide. Removing it from Git history needs a force push.
3. **Bagisto reporting.** Decide whether to remove the call to `updates.bagisto.com` from the Installer package.
4. **Dollar Connect key.** Without it, the stock sync logs an error every 30 minutes.
5. **Backups.** The stack has no automatic database backup.
6. **CI.** Decide whether to add GitHub Actions for tests and image builds.
