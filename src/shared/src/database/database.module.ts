import { DynamicModule, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SnakeNamingStrategy } from './snake-naming.strategy';

@Module({})
export class DatabaseModule {
  static register(schema: string): DynamicModule {
    return {
      module: DatabaseModule,
      imports: [
        TypeOrmModule.forRoot(
          process.env.NODE_ENV === 'test' && process.env.TEST_DB_TYPE !== 'postgres'
            ? {
                type: 'sqlite',
                database: ':memory:',
                autoLoadEntities: true,
                synchronize: true,
                logging: false,
              }
            : {
                type: 'postgres',
                host: process.env.DB_HOST || 'localhost',
                port: Number(process.env.DB_PORT) || 5444,
                username: process.env.DB_USERNAME || 'auction',
                password: process.env.DB_PASSWORD || 'auction',
                database: process.env.DB_DATABASE || 'auction_hub',
                schema: schema,
                namingStrategy: new SnakeNamingStrategy(),
                autoLoadEntities: true,
                synchronize: false,
                logging: true,
              },
        ),
      ],
      exports: [TypeOrmModule],
    };
  }
}
