import { Test, TestingModule } from '@nestjs/testing';
import { GqlAuthGuard } from '@auction/identity/modules/auth/gql-auth.guard';
import { AuthService } from '@auction/identity/modules/auth/auth.service';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';

describe('GqlAuthGuard', () => {
  let guard: GqlAuthGuard;
  let authService: any;

  beforeEach(async () => {
    authService = {
      verifyToken: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GqlAuthGuard,
        {
          provide: AuthService,
          useValue: authService,
        },
      ],
    }).compile();

    guard = module.get<GqlAuthGuard>(GqlAuthGuard);
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('should return true if no auth header (optional auth)', async () => {
    const context = {
      getArgByIndex: jest.fn(),
      getArgs: jest.fn(),
      getType: jest.fn().mockReturnValue('graphql'),
      getClass: jest.fn(),
      getHandler: jest.fn(),
    } as any;
    
    // Mock GqlExecutionContext.create
    jest.spyOn(GqlExecutionContext, 'create').mockReturnValue({
      getContext: () => ({ req: { headers: {} } }),
    } as any);

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('should attach user if token is valid', async () => {
    const payload = { sub: 'uuid', email: 'test@example.com', roles: ['BIDDER'] };
    authService.verifyToken.mockReturnValue(payload);
    
    const req = { headers: { authorization: 'Bearer valid-token' } };
    const context = {
      getType: jest.fn().mockReturnValue('graphql'),
    } as any;

    jest.spyOn(GqlExecutionContext, 'create').mockReturnValue({
      getContext: () => ({ req }),
    } as any);

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
    expect((req as any).user).toEqual(payload);
  });

  it('should throw UnauthorizedException if header type is not Bearer', async () => {
    const req = { headers: { authorization: 'Basic token' } };
    const context = {
      getType: jest.fn().mockReturnValue('graphql'),
    } as any;

    jest.spyOn(GqlExecutionContext, 'create').mockReturnValue({
      getContext: () => ({ req }),
    } as any);

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('should throw UnauthorizedException if token is invalid', async () => {
    authService.verifyToken.mockReturnValue(null);
    
    const req = { headers: { authorization: 'Bearer invalid-token' } };
    const context = {
      getType: jest.fn().mockReturnValue('graphql'),
    } as any;

    jest.spyOn(GqlExecutionContext, 'create').mockReturnValue({
      getContext: () => ({ req }),
    } as any);

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });
});
