import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const port = process.env.CATALOG_PORT || 4002;
  await app.listen(port);
  console.log(`🚀 Catalog service is running on http://localhost:${port}`);
}
bootstrap();
