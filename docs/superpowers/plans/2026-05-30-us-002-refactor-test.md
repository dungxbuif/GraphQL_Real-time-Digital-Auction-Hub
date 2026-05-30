# US-002 Identity Refactor & Test Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor Identity service to split GraphQL from TypeORM entities, implement full US-002 logic, and add comprehensive tests.

**Architecture:** Separation of concerns between database entities (`user.entity.ts`) and GraphQL models (`user.model.ts`). Use Bun for all tasks.

**Tech Stack:** NestJS, GraphQL, TypeORM, Bun, Jest.

---

### Task 1: Refactor User Entity & Model

**Files:**
- Create: `src/identity/src/user/user.model.ts`
- Modify: `src/identity/src/user/user.entity.ts`
- Modify: `src/identity/src/user/user.resolver.ts`
- Modify: `src/identity/src/user/dto/auth.payload.ts`

- [ ] **Step 1: Create GraphQL User Model**
```typescript
import { Directive, Field, ID, ObjectType, registerEnumType } from '@nestjs/graphql';
import { UserRole } from '../common/enum';

registerEnumType(UserRole, { name: 'UserRole' });

@ObjectType()
@Directive('@key(fields: "id")')
export class UserModel {
  @Field(() => ID)
  id!: string;

  @Field({ nullable: true })
  email?: string;

  @Field()
  displayName!: string;

  @Field(() => [UserRole])
  roles!: UserRole[];

  @Field()
  createdAt!: Date;
}
```

- [ ] **Step 2: Clean up TypeORM User Entity**
Remove all GraphQL decorators and `UserModel` related imports.
```typescript
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { UserRole } from '../common/enum';

@Entity({ schema: 'identity', name: 'users' })
export class UserEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true })
  email!: string;

  @Column({ name: 'password_hash' })
  passwordHash!: string;

  @Column({ name: 'display_name' })
  displayName!: string;

  @Column('text', { array: true, default: [UserRole.BIDDER] })
  roles!: UserRole[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
```

- [ ] **Step 3: Update AuthPayload DTO**
```typescript
import { Field, ObjectType } from '@nestjs/graphql';
import { UserModel } from '../user.model';

@ObjectType()
export class AuthPayload {
  @Field()
  accessToken!: string;

  @Field(() => UserModel)
  user!: UserModel;
}
```

- [ ] **Step 4: Update UserResolver to use UserModel and UserEntity**
Mapping between entity and model in the resolver.

- [ ] **Step 5: Run `bun run build:identity` to verify**
Run: `cd src && bun run build:identity`
Expected: PASS

- [ ] **Step 6: Commit**
`git add src/identity/src/user/ && git commit -m "feat: split graphql model from typeorm entity"`

---

### Task 2: Implement Unit Tests

**Files:**
- Create: `src/identity/src/auth/auth.service.spec.ts`
- Create: `src/identity/src/user/user.resolver.spec.ts`

- [ ] **Step 1: Write AuthService Unit Test**
Test password hashing, comparing, and token issuance/verification.

- [ ] **Step 2: Write UserResolver Unit Test**
Test register, login, and me logic with mocked repository and auth service.

- [ ] **Step 3: Run Unit Tests**
Run: `cd src && bun test identity`
Expected: PASS

- [ ] **Step 4: Commit**
`git commit -m "test: add unit tests for auth and user resolver"`

---

### Task 3: Implement E2E Tests

**Files:**
- Create: `src/identity/test/app.e2e-spec.ts`
- Create: `src/identity/test/jest-e2e.json`

- [ ] **Step 1: Setup E2E Test environment**
Use `SuperTest` to send GraphQL queries to the Identity service.

- [ ] **Step 2: Write E2E Tests for US-002**
- Register a user.
- Login with the user.
- Query `me` with the token.
- Verify email privacy (if applicable).

- [ ] **Step 3: Run E2E Tests**
Run: `cd src && bun run test:e2e identity`
Expected: PASS

- [ ] **Step 4: Commit**
`git commit -m "test: add e2e tests for identity service"`

---

### Task 4: Finalize & Squash

- [ ] **Step 1: Rebase and Squash all commits on this branch**
Squash all `fea/us-002` commits into a single one.

- [ ] **Step 2: Final Verification**
Run all tests again.
Run: `cd src && bun test`
Expected: ALL PASS

- [ ] **Step 3: Commit and Push**
`git commit -m "feat: US-002 implementation with split models and full test suite"`
