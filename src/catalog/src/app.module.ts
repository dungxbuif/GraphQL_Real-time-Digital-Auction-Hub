import { Module } from '@nestjs/common';
import { DatabaseModule } from '@auction/shared';

@Module({
  imports: [
    DatabaseModule.register('catalog'),
  ],
})
export class AppModule {}
