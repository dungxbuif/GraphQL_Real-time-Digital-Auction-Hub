import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from '@auction/identity/modules/user/user.entity';
import { UserResolver } from '@auction/identity/modules/user/user.resolver';
import { UserService } from '@auction/identity/modules/user/user.service';
import { AuthModule } from '@auction/identity/modules/auth/auth.module';

@Module({
  imports: [TypeOrmModule.forFeature([UserEntity]), AuthModule],
  providers: [UserResolver, UserService],
  exports: [TypeOrmModule, UserService],
})
export class UserModule {}
