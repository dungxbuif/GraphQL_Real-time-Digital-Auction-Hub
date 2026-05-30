import { Injectable, Scope } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { AuctionItemEntity } from './item.entity';
import DataLoader from 'dataloader';

@Injectable({ scope: Scope.REQUEST })
export class AuctionItemLoader {
  constructor(
    @InjectRepository(AuctionItemEntity)
    private readonly itemRepository: Repository<AuctionItemEntity>,
  ) {}

  public readonly loader = new DataLoader<string, AuctionItemEntity | null>(
    async (auctionIds: readonly string[]) => {
      const items = await this.itemRepository.find({
        where: { auctionId: In([...auctionIds]) },
      });

      const itemMap = new Map(items.map((item) => [item.auctionId, item]));
      return auctionIds.map((id) => itemMap.get(id) || null);
    },
  );
}
