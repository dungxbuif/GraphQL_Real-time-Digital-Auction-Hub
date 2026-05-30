import { DataSource, DataSourceOptions } from 'typeorm';
import { SnakeNamingStrategy } from './snake-naming.strategy';

export const createDataSource = (
  schema: string,
  entities: any[],
  baseDir: string,
  overrideOptions: Partial<DataSourceOptions> = {},
): DataSource => {
  return new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5444,
    username: process.env.DB_USERNAME || 'auction',
    password: process.env.DB_PASSWORD || 'auction',
    database: process.env.DB_DATABASE || 'auction_hub',
    schema,
    namingStrategy: new SnakeNamingStrategy(),
    entities,
    migrations: [baseDir + '/src/migrations/*.ts'],
    ...overrideOptions,
  } as DataSourceOptions);
};
