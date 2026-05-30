import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '@auction/identity/app.module';
import { DatabaseModule } from '@auction/shared';
import { TypeOrmModule } from '@nestjs/typeorm';

describe('Identity Service (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    
    const dbOptions = process.env.TEST_DB_TYPE === 'postgres' 
      ? {
          type: 'postgres' as const,
          host: 'localhost',
          port: 5444,
          username: 'auction',
          password: 'auction',
          database: 'auction_hub',
          schema: 'identity',
          autoLoadEntities: true,
          synchronize: true,
          logging: false,
        }
      : {
          type: 'sqlite' as const,
          database: ':memory:',
          autoLoadEntities: true,
          synchronize: true,
          logging: false,
        };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
    .overrideModule(DatabaseModule)
    .useModule(TypeOrmModule.forRoot(dbOptions))
    .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  const gql = (query: string, variables?: any) => {
    return request(app.getHttpServer())
      .post('/graphql')
      .send({ query, variables });
  };

  let token: string;
  let userId: string;
  const testEmail = `e2e-${Date.now()}@example.com`;

  it('should register a new user', async () => {
    const response = await gql(`
      mutation Register($input: RegisterInput!) {
        register(input: $input) {
          accessToken
          user {
            id
            displayName
            roles
          }
        }
      }
    `, {
      input: {
        email: testEmail,
        password: 'password123',
        displayName: 'E2E User'
      }
    });

    expect(response.status).toBe(200);
    expect(response.body.data.register.accessToken).toBeDefined();
    expect(response.body.data.register.user.displayName).toBe('E2E User');
    token = response.body.data.register.accessToken;
    userId = response.body.data.register.user.id;
  });

  it('should login with registered user', async () => {
    const response = await gql(`
      mutation Login($input: LoginInput!) {
        login(input: $input) {
          accessToken
          user {
            id
          }
        }
      }
    `, {
      input: {
        email: testEmail,
        password: 'password123'
      }
    });

    expect(response.status).toBe(200);
    expect(response.body.data.login.accessToken).toBeDefined();
    expect(response.body.data.login.user.id).toBe(userId);
  });

  it('should get current user with me query', async () => {
    const response = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .send({
        query: `
          query {
            me {
              id
              email
              displayName
            }
          }
        `
      });

    expect(response.status).toBe(200);
    expect(response.body.data.me.id).toBe(userId);
    expect(response.body.data.me.email).toBe(testEmail);
  });

  it('should return null for me query without token', async () => {
    const response = await gql(`
      query {
        me {
          id
        }
      }
    `);

    expect(response.status).toBe(200);
    expect(response.body.data.me).toBeNull();
  });

  it('should mask email for other users (privacy check)', async () => {
    const response = await gql(`
      query ResolveUser($id: ID!) {
        _entities(representations: [{ __typename: "UserModel", id: $id }]) {
          ... on UserModel {
            id
            email
          }
        }
      }
    `, { id: userId });

    expect(response.status).toBe(200);
    expect(response.body.data._entities[0].email).toBeNull();
  });
});
