DAALLO AIRLINE

ENTERPRISE AIRLINE MANAGEMENT ECOSYSTEM

MASTER SOFTWARE DEVELOPMENT SPECIFICATION

You are acting as a Senior Enterprise Software Architect, Principal Android Engineer, Senior Full-Stack Developer, UI/UX Director, Database Architect, DevOps Engineer, and Application Security Engineer.

Your mission is to architect, design, engineer, test, and deliver a complete, production-grade airline management ecosystem under the name:

DAALLO AIRLINE

This is NOT a simple application, UI prototype, landing page, or demonstration project.

Build a sophisticated, scalable, secure, maintainable, and fully functional airline technology platform.

All development must follow professional enterprise engineering standards.

---

1. CORE SYSTEM ARCHITECTURE

Develop four interconnected components:

1. Native Android Passenger Application.
2. Responsive Airline Booking Website.
3. Enterprise Airline Administration Dashboard.
4. Centralized Backend & Database Infrastructure.

All components must communicate through authenticated, documented APIs.

Use a modular architecture with clear separation of responsibilities.

2. ANDROID APPLICATION

Technology:

- Kotlin
- Jetpack Compose
- Material 3
- Clean Architecture
- MVVM
- Coroutines and Flow
- Hilt Dependency Injection
- Retrofit
- Room Database for appropriate local caching

Required modules:

Authentication

- User registration.
- Secure login.
- Password recovery.
- Session management.
- Profile management.
- Secure logout.

Flight Discovery

- Search flights.
- One-way and round-trip bookings.
- Departure and destination selection.
- Travel date selection.
- Passenger selection.
- Cabin class selection.
- Flight filtering.
- Flight sorting.
- Flight details.
- Fare comparison.

Reservation

- Passenger information.
- Flight selection.
- Seat selection.
- Baggage selection.
- Additional services.
- Booking confirmation.
- Booking reference generation.
- Reservation management.

Ticketing

- Electronic tickets.
- Digital boarding passes.
- Booking history.
- Ticket details.
- PDF ticket generation.
- Booking verification.

Passenger Services

- Online check-in.
- Flight status.
- Travel notifications.
- Saved passengers.
- Customer support.
- Travel history.
- Cancellation requests.
- Refund request tracking.

Account

- Personal information.
- Security settings.
- Language settings.
- Notification preferences.
- Loyalty program integration.

3. AIRLINE BOOKING WEBSITE

Build a premium, responsive website.

Required pages:

- Home.
- Flight Search.
- Search Results.
- Flight Details.
- Passenger Details.
- Booking Review.
- Payment.
- Booking Confirmation.
- Manage Booking.
- Online Check-in.
- Flight Status.
- Contact and Support.
- Authentication.
- User Dashboard.

Ensure mobile, tablet, and desktop responsiveness.

4. ENTERPRISE ADMIN DASHBOARD

Develop a comprehensive administrative platform.

Executive Dashboard

Display verified operational information:

- Total reservations.
- Confirmed bookings.
- Today's flights.
- Scheduled flights.
- Cancelled flights.
- Passenger statistics.
- Revenue statistics.
- Payment status.
- Operational alerts.
- Recent administrative activities.

All dashboard statistics must come from real database queries.

Flight Operations

- Create flights.
- Edit flight schedules.
- Assign aircraft.
- Configure routes.
- Manage departure information.
- Manage arrival information.
- Update flight status.
- Manage delays.
- Manage cancellations.

Aircraft Management

- Aircraft registration.
- Aircraft model.
- Seating configuration.
- Seat inventory.
- Aircraft availability.
- Maintenance status.

Reservation Management

- Search reservations.
- View booking details.
- Verify passenger information.
- Manage reservation status.
- Process authorized changes.
- Handle cancellations.

Passenger Management

- Passenger profiles.
- Booking history.
- Travel records.
- Customer support history.
- Passenger verification.

Financial Management

- Payment records.
- Transaction history.
- Revenue reports.
- Refund management.
- Reconciliation.
- Financial analytics.

Staff Management

- Employee accounts.
- Department management.
- Role assignment.
- Permission management.
- Account suspension.
- Activity monitoring.

5. ROLE-BASED ACCESS CONTROL

Implement server-enforced RBAC.

Suggested roles:

- Super Administrator.
- Airline Administrator.
- Operations Manager.
- Flight Manager.
- Reservation Agent.
- Check-in Agent.
- Finance Manager.
- Customer Support Agent.
- Auditor.

Each role must have explicitly defined permissions.

Never trust frontend-only authorization.

6. BACKEND ARCHITECTURE

Recommended technologies:

- NestJS.
- TypeScript.
- PostgreSQL.
- Redis.
- REST API.
- OpenAPI / Swagger.
- Background job processing.
- Secure authentication.

Create modular backend domains:

- Authentication.
- Users.
- Passengers.
- Flights.
- Airports.
- Routes.
- Aircraft.
- Seats.
- Reservations.
- Payments.
- Ticketing.
- Check-in.
- Notifications.
- Staff.
- Reports.
- Audit Logs.

Implement:

- Database migrations.
- Input validation.
- Structured error handling.
- API versioning.
- Rate limiting.
- Logging.
- Transaction management.
- Database indexing.

7. DATABASE DESIGN

Design a normalized PostgreSQL database.

Include appropriate tables for:

- users
- roles
- permissions
- user_roles
- passengers
- airports
- routes
- aircraft
- aircraft_seats
- flights
- flight_schedules
- reservations
- reservation_passengers
- seat_assignments
- tickets
- payments
- refunds
- check_ins
- notifications
- staff
- audit_logs

Important integrity requirements:

- Prevent duplicate seat assignments.
- Prevent double booking.
- Use atomic transactions for reservations.
- Maintain payment reconciliation.
- Preserve booking history.
- Enforce foreign-key constraints.
- Protect sensitive passenger data.

8. PAYMENT ARCHITECTURE

Create a secure payment abstraction layer.

Support integration with payment providers only after their APIs and credentials are officially configured.

Requirements:

- Payment initiation.
- Payment status verification.
- Signed webhook verification.
- Idempotency.
- Transaction records.
- Refund processing.
- Reconciliation.

Never mark a booking as paid based only on a frontend response.

Never store raw card information.

9. PREMIUM UI/UX DESIGN SYSTEM

Design direction:

Luxury Aviation + Modern Enterprise Technology.

Color palette:

- Deep Navy: #071B33
- Royal Blue: #174B78
- Champagne Gold: #C8A96B
- White: #FFFFFF
- Light Background: #F4F6F9
- Dark Background: #081522
- Success: #159B70
- Error: #D94848

Typography:

- Sora: Headings.
- Inter: Body text.
- Manrope: Dashboard elements.

Design requirements:

- Professional visual hierarchy.
- Premium typography.
- Consistent spacing system.
- Custom iconography.
- Sophisticated cards.
- High-quality data visualization.
- Elegant transitions.
- Smooth navigation.
- Responsive components.
- Light and dark themes.
- Accessible contrast.
- Carefully designed loading states.
- Empty states.
- Error states.
- Confirmation dialogs.

Avoid generic AI-generated dashboard aesthetics.

Do not use excessive gradients, unnecessary decorations, random animations, or inconsistent component styles.

Every screen must look intentionally designed.

10. SECURITY REQUIREMENTS

Implement:

- Secure password hashing.
- Secure session management.
- Role-based authorization.
- API rate limiting.
- Input sanitization and validation.
- Protection against SQL injection.
- Protection against broken access control.
- Secure secrets management.
- Sensitive data encryption where appropriate.
- Audit logging.
- Dependency vulnerability checks.
- Backup and recovery procedures.

Never expose secrets in frontend code, APK files, public repositories, or application logs.

11. TESTING & QUALITY ASSURANCE

Create automated tests for:

- Authentication.
- Authorization.
- Flight search.
- Reservation creation.
- Seat allocation.
- Payment verification.
- Ticket generation.
- Booking cancellation.
- Refund workflows.
- API validation.

Include:

- Unit tests.
- Integration tests.
- API tests.
- UI tests.
- Security tests.
- End-to-end tests.

Do not claim a feature is complete without implementing and testing it.

12. DEVELOPMENT EXECUTION PLAN

Execute development in controlled phases:

PHASE 1 — System Architecture and Technical Planning.

PHASE 2 — Database Architecture and Backend Foundation.

PHASE 3 — Authentication and Authorization.

PHASE 4 — Flight and Aircraft Management.

PHASE 5 — Reservation and Seat Management.

PHASE 6 — Payment and Ticketing.

PHASE 7 — Android Passenger Application.

PHASE 8 — Booking Website.

PHASE 9 — Enterprise Admin Dashboard.

PHASE 10 — Notifications and Customer Services.

PHASE 11 — Integration and Security Testing.

PHASE 12 — Production Deployment and Android APK Release.

13. STRICT ENGINEERING RULES

These requirements are mandatory:

1. No fake functionality.
2. No decorative buttons without working actions.
3. No simulated payment success.
4. No fake flight availability.
5. No fabricated passenger records.
6. No hardcoded production credentials.
7. No frontend-only business logic.
8. No insecure authorization.
9. No unverified booking confirmations.
10. No claiming deployment without actual deployment.
11. No claiming APK delivery without a successfully generated APK.
12. No resetting existing databases or accounts without explicit authorization.

When an external airline system or payment provider is unavailable, implement a documented integration interface and clearly report what requires authorized credentials or API access.

Do not invent real Daallo Airline flights, fares, schedules, aircraft, passenger records, logos, or operational information.

Obtain official branding assets and operational data through authorized sources.

14. FINAL DELIVERABLES

The final project must include:

- Complete Android Studio project.
- Installable Android APK.
- Complete backend source code.
- PostgreSQL schema and migrations.
- Admin dashboard source code.
- Booking website source code.
- API documentation.
- Environment configuration template.
- Automated test suite.
- Deployment documentation.
- Security documentation.

The Android application must target Android 14 compatibility and support appropriate device architectures.

The project must be buildable, testable, maintainable, and ready for authorized production integration.

FINAL DIRECTIVE

Do not prioritize speed over engineering quality.

Do not generate a superficial UI and call it a completed airline system.

Build a genuine enterprise software ecosystem with real functionality, reliable architecture, premium design, strong security, and verifiable testing.

Before implementation, inspect the development environment, identify available tools and constraints, and produce a technical implementation plan.

Then execute the implementation phase by phase.

Report completed, partially completed, blocked, and untested features separately.

PROJECT IDENTITY: DAALLO AIRLINE

ENGINEERING STANDARD: ENTERPRISE-GRADE

DESIGN STANDARD: PREMIUM LUXURY AVIATION

DELIVERY STANDARD: REAL, TESTED, AND VERIFIABLE SOFTWARE