# SFAS — School Finance Administration System

![CI](https://github.com/youssef50505/SFAS/actions/workflows/ci.yml/badge.svg)

A full-stack finance system for a school: a Spring Boot REST API, an Angular admin portal and a Flutter mobile client. Staff sign in with an email and password, and the system tracks vendors, items, bills, fund requests, collections, reports and notifications under two roles, `ADMIN` (school supervisor) and `FINANCE_OFFICER` (company finance side).

![Login screen of the Angular portal, built from this repository](docs/screenshots/login.png)

## What it does

- **Authentication.** `POST /api/v1/auth/login` checks the email and password, returns a JWT plus the user profile. Every other endpoint requires the token; the Angular app attaches it with an HTTP interceptor and guards routes by role.
- **Vendors.** Create, list, read, update and delete vendors with contact email, phone, tax id and address.
- **Items.** Item catalogue with create, list, read, update and delete.
- **Bills.** Create and list bills, read one, and move it through `PENDING` / `APPROVED` / `REJECTED` with an urgency level (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`).
- **Fund requests.** Submit a request, list requests, change the status of one.
- **Collections.** `GET /api/v1/collections/metrics` returns collection totals for the day, week, month and year.
- **Reports.** Create and list reports, and hide a report that should no longer show.
- **Notifications.** In-app notifications can be listed and deleted; Spring Mail is wired for email delivery.
- **Users.** A signed-in user can update their own profile.

The API surface is documented field by field in [`docs/api/endpoints.json`](docs/api/endpoints.json); the database model is in [`docs/database/erd.mmd`](docs/database/erd.mmd) with a rendered ERD next to it.

## Stack

Versions are the ones pinned in `sfas-backend/pom.xml`, `sfas-ui/package.json` and `sfas_mobile/pubspec.yaml`.

| Part | Technology |
|---|---|
| API | Spring Boot 4.2.0, Java 21, Spring Web MVC, Spring Data JPA, Spring Security, Spring Mail, Bean Validation, Actuator |
| API libraries | PostgreSQL JDBC driver, Lombok, MapStruct 1.6.3, JJWT 0.13.0, springdoc-openapi 3.2.1 |
| Portal | Angular 22.3.2, TypeScript 6.0.3, Tailwind CSS 4.3.5, RxJS 7.8.2 |
| Charts | apexcharts 8.10.0 with ng-apexcharts 3.2.0, ag-charts 14.3.0, GSAP 3.15.1 |
| Portal tests | Vitest 5.1.2 with jsdom 31, through the `@angular/build:unit-test` builder |
| Mobile | Flutter (Dart SDK ^3.11.5) with dio |

## Repository layout

```
sfas-backend/   Spring Boot API
  src/main/java/com/sfas/sfas_backend/
    controller/  REST endpoints (auth, vendors, items, bills, funds, collections, reports, notifications, users)
    service/     business logic and implementations
    repository/  Spring Data repositories
    domain/      JPA entities and enums
    dto/         request and response objects
    mapper/      MapStruct mappers
    security/    JWT filter, token utility, security configuration
  src/test/      Spring context test
sfas-ui/        Angular portal
  src/app/core/      stores (signals), guards, interceptors, services, models
  src/app/features/  admin and finance dashboards, vendors, items, bills, funds, collections, reports, notifications, login
  src/app/layout/    shell, sidebar, header
  src/app/shared/    reusable components such as the toast and the review modal
sfas_mobile/    Flutter client (auth, dashboard, bills, funds)
seed/           Node script that fills a local database with demo data
docs/           requirements, plan, API reference, ERD, screenshots
```

## Run it locally

### API

Requires JDK 21 and a PostgreSQL database named `sfas` reachable with the credentials in `sfas-backend/src/main/resources/application.properties` (`postgres` / `mydb` on `localhost:5432`).

```bash
cd sfas-backend
./mvnw spring-boot:run
```

The API listens on `http://localhost:8080`. Springdoc is on the classpath and `/swagger-ui.html`, `/swagger-ui/**` and `/v3/api-docs/**` are permitted without a token, so the generated API docs are available there.

### Portal

```bash
cd sfas-ui
npm ci
npm start          # http://localhost:4200
```

The portal reads its API base URL from `src/environments/environment.ts`, which points at `http://localhost:8080`.

A production build is `npm run build` and lands in `dist/sfas-ui/browser`; serving that folder with any static file server gives the same app.

### Demo data

```bash
cd seed
npm install
node seed.js
```

The script truncates the finance tables and writes demo vendors, items, bills and users. It creates the accounts `admin@school.com` and `finance@company.com`, both with the password from the `SEED_PASSWORD` environment variable.

### Mobile client

The API base URL is a build-time value, not a constant in the code. `sfas_mobile/lib/core/constants/endpoints.dart` reads `SFAS_API_BASE_URL`, and the default `http://10.0.2.2:8080/api/v1` is how the Android emulator reaches a server on the host machine.

```bash
cd sfas_mobile
flutter pub get
flutter run                                                    # emulator default
flutter run --dart-define=SFAS_API_BASE_URL=https://api.example.com/api/v1
```

There is no Flutter toolchain on the machine this was prepared on, so the app was not built or run locally: `flutter pub get`, `flutter analyze` and `flutter test` run in the `mobile` job of the CI workflow, and that job is the proof.

## Tests

Frontend unit tests run with Vitest:

```bash
cd sfas-ui
npm test
```

19 specs pass, covering the auth store (persistence, role flags, clearing, partial updates), `authGuard`, `roleGuard`, the bearer-token interceptor and the root component.

The backend suite runs against in-memory H2 in PostgreSQL mode (`sfas-backend/src/test/resources/application.properties`), so it needs no database:

```bash
cd sfas-backend
mvn -B verify
```

10 tests pass (`mvn -B test`, measured in this pass): the context-load test, three `JwtUtil` tests (a token is valid for its own user, invalid for another user, and a tampered or malformed token is rejected instead of throwing) and six authorization probes that post to the real endpoints over HTTP. Before this change the single context-load test errored, because it needed a live PostgreSQL and a `JavaMailSender` bean.

The Flutter app has `sfas_mobile/test/models_test.dart` (Vendor parsing and the API base URL contract) and is exercised by the `mobile` CI job.

## Production

The API reads every environment-specific value from the environment and has a `prod` profile. Copy `.env.example` to `.env`, fill in `JWT_SECRET` and `DB_PASSWORD`, and run the stack:

```bash
docker compose up -d --build
```

That starts PostgreSQL 17, the API on port 8080 and the portal on port 4200. `nginx` serves the built portal and proxies `/api/` to the backend on the same origin, so there is no CORS configuration to maintain and no API host baked into the bundle (`src/environments/environment.prod.ts` has `apiUrl: ''`).

Health endpoints: `GET http://localhost:8080/actuator/health` for the API and `GET http://localhost:4200/healthz` for the portal. Both containers declare a `HEALTHCHECK`.

Without Docker, the same result on one machine:

```bash
# API (needs JDK 21, Maven and a PostgreSQL it can reach)
cd sfas-backend
export JWT_SECRET=... DB_PASSWORD=... DB_URL=jdbc:postgresql://localhost:5432/sfas DB_USERNAME=postgres
mvn -B package
java -jar target/sfas-backend-0.0.1-SNAPSHOT.jar --spring.profiles.active=prod

# Portal (needs Node 22; the production build is memory hungry, so cap the workers)
cd ../sfas-ui
npm ci
NG_BUILD_MAX_WORKERS=2 npx ng build --configuration production
# dist/sfas-ui/browser is the static bundle; serve it with any web server and
# proxy /api to the backend
```

Set `CORS_ALLOWED_ORIGINS` (comma-separated, e.g. `https://sfas.example.com`) when the portal is served from a different origin than the API. In the compose setup nginx proxies `/api` on the same origin, so the browser never makes a cross-origin call.

The `prod` profile turns SQL logging off and disables the springdoc API docs and Swagger UI. Graceful shutdown is on (`server.shutdown=graceful`, 20 s), so a redeploy lets in-flight requests finish.

### CI

`.github/workflows/ci.yml` runs three free jobs on `ubuntu-latest`: `mvn -B verify` for the API, `npm ci` + `ng test` + `ng build --configuration production` for the portal, and `flutter pub get` + `flutter analyze` + `flutter test` for the mobile client. No paid runners or actions are used.

## Known limitations

- **Credentials come from the environment.** `jwt.secret` and `spring.datasource.password` have no defaults: the API refuses to start without `JWT_SECRET` and `DB_PASSWORD`. `.env.example` lists every variable without values.
- **No migrations.** Schema changes come from `spring.jpa.hibernate.ddl-auto=update`.
- **Email is not configured.** `spring.mail.*` holds placeholder values, so notification emails will fail until a real mailbox is set in.
- **Backend test coverage is thin.** Only the context-load test exists; services, controllers and mappers have no unit tests.
- **Collections metrics are readable by both roles in the API.** `CollectionController` allows `ADMIN` and `FINANCE_OFFICER` on `GET /api/v1/collections/metrics`, while the portal shows the collections page to `ADMIN` only. Deliberate for now: a finance officer reading collection totals is plausible business behaviour, and the role check does exist. Tightening it is a product decision, not a bug fix.
- **Bundle budgets.** `header.component.css`, `review-modal.component.css` and `bills.component.css` exceed Angular's 4 kB per-component style budget, which shows as build warnings.
- **The mobile client pins Flutter 3.44.9 in CI.** From Flutter 3.47 `package:flutter/material.dart` is deprecated in favour of `material_ui`, and that rename touches every screen in `sfas_mobile`. There is no Flutter toolchain on the machine this was prepared on, so the import migration could not be compiled or checked, and CI pins the newest stable release that still builds the app clean (Dart 3.12.2) rather than shipping an unverified rename. Moving past 3.47 is a separate change with its own verification.
- **The mobile client was not exercised on this machine.** There is no Flutter toolchain here; the CI `mobile` job runs `flutter pub get`, `flutter analyze` and `flutter test`, and the screenshots above are from the portal.
- **Docker images were not built here.** No Docker daemon was available; the `Dockerfile`s and `docker-compose.yml` are written for the commands in the deploy section below and were not executed.

## UI conventions

- No emoji in the interface, ever. Icons are inline SVG with `aria-hidden="true"`, so they scale with their container and carry no font dependency.

## Author

Youssef Hassan.

## License

MIT, see [LICENSE](LICENSE).
