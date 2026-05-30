import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '@auction/identity/app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const port = process.env.IDENTITY_PORT || 4001;
  await app.listen(port);
  console.log(`🚀 Identity service is running on http://localhost:${port}`);
}
bootstrap();
