# SFAS — School Finance Administration System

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
| API | Spring Boot 4.1.0, Java 21, Spring Web MVC, Spring Data JPA, Spring Security, Spring Mail, Bean Validation |
| API libraries | PostgreSQL JDBC driver, Lombok, MapStruct 1.6.0.Beta1, JJWT 0.12.5, springdoc-openapi 2.5.0 |
| Portal | Angular 21.2, TypeScript 5.9, Tailwind CSS 4, RxJS 7.8 |
| Charts | apexcharts 5.15 with ng-apexcharts 2.4, ag-charts-angular 13.3, GSAP 3.15 |
| Portal tests | Vitest 4 with jsdom, through the `@angular/build:unit-test` builder |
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

`sfas_mobile/lib/core/constants/endpoints.dart` points at `http://10.0.2.2:8080/api/v1`, which is how the Android emulator reaches a server running on the host machine. Run it with `flutter run` from `sfas_mobile/`.

## Tests

Frontend unit tests run with Vitest:

```bash
cd sfas-ui
npm test
```

19 specs pass, covering the auth store (persistence, role flags, clearing, partial updates), `authGuard`, `roleGuard`, the bearer-token interceptor and the root component.

The backend has a single test, `SfasBackendApplicationTests`, which loads the Spring context. It needs JDK 21 and a reachable PostgreSQL instance, so it was not run while preparing this README (the machine used had JDK 11 only). The Flutter app still carries the generated widget test.

## Known limitations

- **Credentials in the repository.** `application.properties` commits a JWT signing secret, the database password and a placeholder SMTP account. Replace all three before running this anywhere but a local machine.
- **No migrations.** Schema changes come from `spring.jpa.hibernate.ddl-auto=update`.
- **Email is not configured.** `spring.mail.*` holds placeholder values, so notification emails will fail until a real mailbox is set in.
- **Backend test coverage is thin.** Only the context-load test exists; services, controllers and mappers have no unit tests.
- **Bundle budgets.** `header.component.css`, `review-modal.component.css` and `bills.component.css` exceed Angular's 4 kB per-component style budget, which shows as build warnings.
- **The mobile client was not exercised.** It is included as source only; the screenshots and tests above are from the portal.

## Author

Youssef Hassan.

## License

MIT, see [LICENSE](LICENSE).
