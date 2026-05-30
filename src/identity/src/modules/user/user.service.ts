import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthService } from '@auction/identity/modules/auth/auth.service';
import { AuthPayload } from '@auction/identity/modules/user/dto/auth.payload';
import { LoginInput } from '@auction/identity/modules/user/dto/login.input';
import { RegisterInput } from '@auction/identity/modules/user/dto/register.input';
import { UserEntity } from '@auction/identity/modules/user/user.entity';
import { UserModel } from '@auction/identity/modules/user/user.model';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly authService: AuthService,
  ) {}

  async register(input: RegisterInput): Promise<AuthPayload> {
    const passwordHash = await this.authService.hashPassword(input.password);
    const user = this.userRepository.create({
      ...input,
      passwordHash,
    });
    const savedUser = await this.userRepository.save(user);
    const accessToken = this.authService.issueToken({
      sub: savedUser.id,
      email: savedUser.email,
      roles: savedUser.roles,
    });

    return { accessToken, user: this.mapToModel(savedUser) };
  }

  async login(input: LoginInput): Promise<AuthPayload> {
    const user = await this.userRepository.findOne({ where: { email: input.email } });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isValid = await this.authService.comparePassword(input.password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const accessToken = this.authService.issueToken({
      sub: user.id,
      email: user.email,
      roles: user.roles,
    });

    return { accessToken, user: this.mapToModel(user) };
  }

  async findById(id: string): Promise<UserEntity | null> {
    return this.userRepository.findOne({ where: { id } });
  }

  mapToModel(user: UserEntity): UserModel {
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      roles: user.roles,
      createdAt: user.createdAt,
    };
  }
}
