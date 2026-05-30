import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { In } from 'typeorm';
import { AuctionItemEntity } from '../../modules/item/item.entity';
import { AuctionItemLoader } from '../../modules/item/item.loader';

describe('AuctionItemLoader', () => {
  let loader: AuctionItemLoader;
  let repository: any;

  beforeEach(async () => {
    repository = {
      find: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuctionItemLoader,
        {
          provide: getRepositoryToken(AuctionItemEntity),
          useValue: repository,
        },
      ],
    }).compile();

    loader = await module.resolve<AuctionItemLoader>(AuctionItemLoader);
  });

  it('should be defined', () => {
    expect(loader).toBeDefined();
    expect(loader.loader).toBeDefined();
  });

  it('should batch and load auction items correctly', async () => {
    const mockItems = [
      { id: 'item-1', auctionId: 'auction-1', title: 'Item 1', startingPrice: 100 },
      { id: 'item-2', auctionId: 'auction-2', title: 'Item 2', startingPrice: 200 },
    ];

    repository.find.mockResolvedValue(mockItems);

    const promise1 = loader.loader.load('auction-1');
    const promise2 = loader.loader.load('auction-2');
    const promise3 = loader.loader.load('auction-3'); // No item

    const [result1, result2, result3] = await Promise.all([promise1, promise2, promise3]);

    expect(repository.find).toHaveBeenCalledTimes(1);
    expect(repository.find).toHaveBeenCalledWith({
      where: { auctionId: In(['auction-1', 'auction-2', 'auction-3']) },
    });

    expect(result1).toEqual(mockItems[0]);
    expect(result2).toEqual(mockItems[1]);
    expect(result3).toBeNull();
  });
});
