import { Test, TestingModule } from '@nestjs/testing';
import { AuctionService } from '../../modules/auction/auction.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AuctionEntity } from '../../modules/auction/auction.entity';
import { AuctionStatus } from '../../common/enum';
import { CursorService } from '../../modules/common/cursor.service';

describe('AuctionService', () => {
  let service: AuctionService;
  let repository: any;
  let cursorService: any;

  beforeEach(async () => {
    repository = {
      find: jest.fn(),
      findOne: jest.fn(),
    };

    cursorService = {
      encode: jest.fn(),
      decode: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuctionService,
        {
          provide: getRepositoryToken(AuctionEntity),
          useValue: repository,
        },
        {
          provide: CursorService,
          useValue: cursorService,
        },
      ],
    }).compile();

    service = module.get<AuctionService>(AuctionService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return paginated auctions without cursor', async () => {
      const mockAuctions = [
        { id: '1', status: AuctionStatus.OPEN, sellerId: 's1', createdAt: new Date() },
        { id: '2', status: AuctionStatus.OPEN, sellerId: 's2', createdAt: new Date() },
      ];
      repository.find.mockResolvedValue(mockAuctions);
      cursorService.encode.mockReturnValue('cursor');

      const result = await service.findAll(1);

      expect(repository.find).toHaveBeenCalledWith({
        where: { status: AuctionStatus.OPEN },
        order: { createdAt: 'DESC', id: 'DESC' },
        take: 2,
      });

      expect(result.edges.length).toBe(1);
      expect(result.pageInfo.hasNextPage).toBe(true);
      expect(result.pageInfo.endCursor).toBe('cursor');
    });

    it('should return paginated auctions with cursor', async () => {
      const mockAuctions = [
        { id: '1', status: AuctionStatus.OPEN, sellerId: 's1', createdAt: new Date() },
      ];
      repository.find.mockResolvedValue(mockAuctions);
      cursorService.decode.mockReturnValue({ createdAt: new Date(), id: 'cursor-id' });
      cursorService.encode.mockReturnValue('new-cursor');

      const result = await service.findAll(10, 'old-cursor');

      expect(repository.find).toHaveBeenCalled();
      expect(result.edges.length).toBe(1);
      expect(result.pageInfo.hasNextPage).toBe(false);
    });
  });

  describe('findById', () => {
    it('should find an auction by id', async () => {
      repository.findOne.mockResolvedValue({ id: '1' });
      const result = await service.findById('1');
      expect(result?.id).toBe('1');
    });
  });
});
