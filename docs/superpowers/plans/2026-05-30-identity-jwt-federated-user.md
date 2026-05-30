# Identity JWT Federated User Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the Identity service as an Apollo Federation subgraph with JWT authentication and PostgreSQL storage.

**Architecture:** A NestJS application following the Repository pattern for data access. It uses `jsonwebtoken` for manual JWT management and `bcrypt` for password security.

**Tech Stack:** NestJS, GraphQL (Apollo), TypeORM, PostgreSQL, jsonwebtoken, bcrypt, Bun.

---

### Task 1: Project Setup & Dependencies

**Files:**
- Modify: `src/package.json`
- Modify: `src/identity/src/app.module.ts`

- [ ] **Step 1: Add dependencies to root package.json using Bun**
Run: `bun add bcrypt jsonwebtoken @nestjs/graphql @nestjs/apollo @apollo/subgraph graphql @types/bcrypt @types/jsonwebtoken`
(Run inside `src/` directory)

- [ ] **Step 2: Configure GraphQL Subgraph in AppModule**
```typescript
import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloFederationDriver, ApolloFederationDriverConfig } from '@nestjs/apollo';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloFederationDriverConfig>({
      driver: ApolloFederationDriver,
      autoSchemaFile: {
        federation: 2,
      },
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT, 10) || 5432,
      username: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'auction_db',
      autoLoadEntities: true,
      synchronize: false, // Use migrations/init scripts
      schema: 'identity',
    }),
  ],
})
export class AppModule {}
```

- [ ] **Step 3: Commit**
`git add src/package.json src/identity/src/app.module.ts && git commit -m "chore: identity project setup and graphql/typeorm config"`

---

### Task 2: User Entity & Data Model

**Files:**
- Create: `src/identity/src/user/user.entity.ts`
- Create: `src/identity/src/user/user.module.ts`
- Modify: `src/identity/src/app.module.ts`

- [ ] **Step 1: Create User Entity**
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';
import { ObjectType, Field, ID, registerEnumType } from '@nestjs/graphql';
import { Directive } from '@nestjs/graphql';

export enum UserRole {
  BIDDER = 'BIDDER',
  SELLER = 'SELLER',
  ADMIN = 'ADMIN',
}

registerEnumType(UserRole, { name: 'UserRole' });

@Entity({ schema: 'identity', name: 'users' })
@ObjectType()
@Directive('@key(fields: "id")')
export class User {
  @PrimaryGeneratedColumn('uuid')
  @Field(() => ID)
  id: string;

  @Column({ unique: true })
  @Field({ nullable: true })
  email: string;

  @Column({ name: 'password_hash' })
  passwordHash: string;

  @Column({ name: 'display_name' })
  @Field()
  displayName: string;

  @Column('text', { array: true, default: [UserRole.BIDDER] })
  @Field(() => [UserRole])
  roles: UserRole[];

  @CreateDateColumn({ name: 'created_at' })
  @Field()
  createdAt: Date;
}
```

- [ ] **Step 2: Initialize UserModule**
```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  exports: [TypeOrmModule],
})
export class UserModule {}
```

- [ ] **Step 3: Register UserModule in AppModule**
- [ ] **Step 4: Commit**
`git commit -m "feat: user entity and module"`

---

### Task 3: Auth Logic (JWT & Bcrypt)

**Files:**
- Create: `src/identity/src/auth/auth.service.ts`
- Create: `src/identity/src/auth/auth.module.ts`

- [ ] **Step 1: Implement AuthService**
```typescript
import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class AuthService {
  private readonly secret = process.env.JWT_SECRET || 'secret';

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
  }

  async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  issueToken(payload: any): string {
    return jwt.sign(payload, this.secret, { expiresIn: '1h' });
  }

  verifyToken(token: string): any {
    try {
      return jwt.verify(token, this.secret);
    } catch {
      return null;
    }
  }
}
```

- [ ] **Step 2: Commit**
`git commit -m "feat: auth service for jwt and hashing"`

---

### Task 4: GraphQL Resolvers (Register & Login)

**Files:**
- Create: `src/identity/src/user/user.resolver.ts`
- Create: `src/identity/src/user/dto/register.input.ts`
- Create: `src/identity/src/user/dto/login.input.ts`
- Create: `src/identity/src/user/dto/auth.payload.ts`

- [ ] **Step 1: Implement Register Mutation**
- [ ] **Step 2: Implement Login Mutation**
- [ ] **Step 3: Implement Entity Resolution (`resolveReference`)**
- [ ] **Step 4: Commit**
`git commit -m "feat: register and login resolvers"`

---

### Task 5: Authentication Guard & Email Privacy

**Files:**
- Create: `src/identity/src/auth/gql-auth.guard.ts`
- Modify: `src/identity/src/user/user.resolver.ts`

- [ ] **Step 1: Implement GqlAuthGuard**
- [ ] **Step 2: Apply Guard to `me` query**
- [ ] **Step 3: Implement Email Privacy Logic in Resolver**
- [ ] **Step 4: Commit**
`git commit -m "feat: gql auth guard and email privacy"`

---

### Task 6: Verification & Testing

- [ ] **Step 1: Run Unit Tests for AuthService**
- [ ] **Step 2: Run E2E Tests for Register/Login/Me**
- [ ] **Step 3: Verify Federation Schema**
- [ ] **Step 4: Commit**
`git commit -m "test: identity service verification"`
