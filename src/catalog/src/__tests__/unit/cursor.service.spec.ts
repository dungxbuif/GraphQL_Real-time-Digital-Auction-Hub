import { CursorService } from '@auction/catalog/modules/common/cursor.service';
import { Test, TestingModule } from '@nestjs/testing';

describe('CursorService', () => {
  let service: CursorService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CursorService],
    }).compile();

    service = module.get<CursorService>(CursorService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should encode and decode cursor correctly', () => {
    const params = {
      createdAt: new Date('2026-05-30T10:00:00Z'),
      id: 'uuid-123',
    };

    const encoded = service.encode(params);
    expect(encoded).toBeDefined();
    expect(typeof encoded).toBe('string');

    const decoded = service.decode(encoded);
    expect(decoded).toEqual(params);
  });

  it('should return null for invalid cursor', () => {
    expect(service.decode('invalid-base64')).toBeNull();
    expect(service.decode('eyBpbnZhbGlkOiBqc29uIH0=')).toBeNull(); // { invalid: json }
  });
});
