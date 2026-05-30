import { Test, TestingModule } from '@nestjs/testing';
import { UserResolver } from '@auction/identity/modules/user/user.resolver';
import { UserService } from '@auction/identity/modules/user/user.service';
import { AuthService } from '@auction/identity/modules/auth/auth.service';
import { UserRole } from '@auction/identity/common/enum';

describe('UserResolver', () => {
  let resolver: UserResolver;
  let userService: any;

  const mockUser: any = {
    id: 'uuid',
    email: 'test@example.com',
    displayName: 'Test User',
    roles: [UserRole.BIDDER],
    createdAt: new Date(),
  };

  beforeEach(async () => {
    userService = {
      register: jest.fn().mockResolvedValue({ accessToken: 'token', user: mockUser }),
      login: jest.fn().mockResolvedValue({ accessToken: 'token', user: mockUser }),
      findById: jest.fn().mockResolvedValue(mockUser),
      mapToModel: jest.fn().mockReturnValue(mockUser),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserResolver,
        {
          provide: UserService,
          useValue: userService,
        },
        {
          provide: AuthService,
          useValue: {
            verifyToken: jest.fn(),
          },
        },
      ],
    }).compile();

    resolver = module.get<UserResolver>(UserResolver);
  });

  it('should be defined', () => {
    expect(resolver).toBeDefined();
  });

  describe('register', () => {
    it('should call userService.register', async () => {
      const input = { email: 'test@example.com', password: 'password', displayName: 'Test User' };
      const result = await resolver.register(input);
      expect(userService.register).toHaveBeenCalledWith(input);
      expect(result.accessToken).toBe('token');
    });
  });

  describe('login', () => {
    it('should call userService.login', async () => {
      const input = { email: 'test@example.com', password: 'password' };
      const result = await resolver.login(input);
      expect(userService.login).toHaveBeenCalledWith(input);
      expect(result.accessToken).toBe('token');
    });
  });

  describe('me', () => {
    it('should call userService.findById', async () => {
      const ctx = { req: { user: { sub: 'uuid' } } };
      const result = await resolver.me(ctx);
      expect(userService.findById).toHaveBeenCalledWith('uuid');
      expect(result).toEqual(mockUser);
    });

    it('should return null if not authenticated', async () => {
      const ctx = { req: {} };
      const result = await resolver.me(ctx);
      expect(result).toBeNull();
    });
  });

  describe('email privacy', () => {
    it('should return email if same user', async () => {
      const ctx = { req: { user: { sub: 'uuid', roles: [UserRole.BIDDER] } } };
      const result = await resolver.email(mockUser, ctx);
      expect(result).toBe('test@example.com');
    });

    it('should return email if admin', async () => {
      const ctx = { req: { user: { sub: 'other', roles: [UserRole.ADMIN] } } };
      const result = await resolver.email(mockUser, ctx);
      expect(result).toBe('test@example.com');
    });

    it('should return null if different user and not admin', async () => {
      const ctx = { req: { user: { sub: 'other', roles: [UserRole.BIDDER] } } };
      const result = await resolver.email(mockUser, ctx);
      expect(result).toBeNull();
    });
  });
});
