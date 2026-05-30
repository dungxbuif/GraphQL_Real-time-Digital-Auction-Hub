import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '@auction/identity/modules/auth/auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AuthService],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('password hashing', () => {
    it('should hash a password', async () => {
      const password = 'password123';
      const hash = await service.hashPassword(password);
      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
    });

    it('should compare password correctly', async () => {
      const password = 'password123';
      const hash = await service.hashPassword(password);
      expect(await service.comparePassword(password, hash)).toBe(true);
      expect(await service.comparePassword('wrongpassword', hash)).toBe(false);
    });
  });

  describe('JWT tokens', () => {
    it('should issue and verify a token', () => {
      const payload = { sub: 'user-id', email: 'test@example.com', roles: ['BIDDER'] };
      const token = service.issueToken(payload);
      expect(token).toBeDefined();

      const verified = service.verifyToken(token);
      expect(verified).toMatchObject(payload);
    });

    it('should return null for invalid tokens', () => {
      expect(service.verifyToken('invalid-token')).toBeNull();
    });
  });
});
