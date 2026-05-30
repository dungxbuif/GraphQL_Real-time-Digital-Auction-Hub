# Project Rules & Architecture Mandates

This document serves as the source of truth for architectural standards, development workflows, and review-driven rules for the project.

## General Principles
- **Runtime & Package Manager:** Use **Bun** (latest stable) for all operations (dependency management, testing, runtime).
- **Import Style:** ALWAYS use **absolute import aliases** (e.g., `@auction/shared/*`, `@auction/identity/*`). Relative imports are forbidden except for sibling files in the same directory if absolutely necessary, but aliases are preferred.
- **Commit Management:** All work for a single ticket/feature branch must be **squashed into a single commit** before final review/merge.

## Service Architecture
- **Structure:** 
    - Modules must reside in a `modules/` directory within the service source (e.g., `src/<service>/src/modules/<module-name>`).
    - Business logic must be separated from controllers/resolvers. Use **dedicated Service classes**.
- **Entities:**
    - TypeORM entities must be unified and independent of environment-specific hacks.
    - GraphQL models (`*.model.ts`) must be separate from TypeORM entities (`*.entity.ts`) to maintain a clean boundary between DB and API contracts.

## Testing & Quality
- **Test Location:** All tests must be located in `src/<service>/src/__tests__/`, split into `unit/` and `e2e/`.
- **Unit Testing:** Focus on business logic in services and resolvers. **Mock all external dependencies** (repositories, other services). Unit tests must NOT touch the database.
- **E2E Testing:** Verify the entire stack (API, Guards, DB). Use a real database (e.g., PostgreSQL in Docker) for high-fidelity verification.
- **Coverage:** Minimum required test coverage for all feature code is **80%**. Aim for 95%+ for critical modules.
- **Verification:** Changes are only considered complete once both unit and E2E tests pass.

## Database & Migrations
- **Configuration:** Centralize TypeORM `DataSource` configuration in the `shared` library using a factory pattern.
- **Migrations:** All schema changes must be handled through TypeORM migrations. Never use `synchronize: true` in production or shared dev environments. Use the centralized `createDataSource` factory and pass `__dirname` to automatically configure migration paths (standardized to `src/migrations/*.ts`).
