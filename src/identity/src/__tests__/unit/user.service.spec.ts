import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from '@auction/identity/modules/user/user.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UserEntity } from '@auction/identity/modules/user/user.entity';
import { AuthService } from '@auction/identity/modules/auth/auth.service';
import { UserRole } from '@auction/identity/common/enum';
import { UnauthorizedException } from '@nestjs/common';

describe('UserService', () => {
  let service: UserService;
  let repository: any;
  let authService: any;

  const mockUser: UserEntity = {
    id: 'uuid',
    email: 'test@example.com',
    passwordHash: 'hash',
    displayName: 'Test User',
    roles: [UserRole.BIDDER],
    createdAt: new Date(),
  };

  beforeEach(async () => {
    repository = {
      create: jest.fn().mockImplementation((dto) => dto),
      save: jest.fn().mockResolvedValue(mockUser),
      findOne: jest.fn(),
    };

    authService = {
      hashPassword: jest.fn().mockResolvedValue('hash'),
      comparePassword: jest.fn(),
      issueToken: jest.fn().mockReturnValue('token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: getRepositoryToken(UserEntity),
          useValue: repository,
        },
        {
          provide: AuthService,
          useValue: authService,
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    it('should register a new user', async () => {
      const input = { email: 'test@example.com', password: 'password', displayName: 'Test User' };
      const result = await service.register(input);

      expect(authService.hashPassword).toHaveBeenCalledWith('password');
      expect(repository.create).toHaveBeenCalled();
      expect(repository.save).toHaveBeenCalled();
      expect(authService.issueToken).toHaveBeenCalled();
      expect(result).toEqual({ accessToken: 'token', user: expect.any(Object) });
    });
  });

  describe('login', () => {
    it('should login a user with valid credentials', async () => {
      repository.findOne.mockResolvedValue(mockUser);
      authService.comparePassword.mockResolvedValue(true);

      const result = await service.login({ email: 'test@example.com', password: 'password' });

      expect(result).toEqual({ accessToken: 'token', user: expect.any(Object) });
    });

    it('should throw UnauthorizedException for invalid email', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.login({ email: 'wrong@example.com', password: 'password' }))
        .rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for invalid password', async () => {
      repository.findOne.mockResolvedValue(mockUser);
      authService.comparePassword.mockResolvedValue(false);

      await expect(service.login({ email: 'test@example.com', password: 'wrong' }))
        .rejects.toThrow(UnauthorizedException);
    });
  });

  describe('findById', () => {
    it('should return user by id', async () => {
      repository.findOne.mockResolvedValue(mockUser);
      const result = await service.findById('uuid');
      expect(result).toEqual(mockUser);
    });
  });
});
