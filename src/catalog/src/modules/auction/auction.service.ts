import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, And } from 'typeorm';
import { AuctionEntity } from './auction.entity';
import { AuctionStatus } from '@auction/catalog/common/enum';
import { AuctionModel, AuctionConnection } from './auction.model';
import { CursorService } from '@auction/catalog/modules/common/cursor.service';

@Injectable()
export class AuctionService {
  constructor(
    @InjectRepository(AuctionEntity)
    private readonly auctionRepository: Repository<AuctionEntity>,
    private readonly cursorService: CursorService,
  ) {}

  async findAll(first: number = 10, after?: string): Promise<AuctionConnection> {
    let where: any = { status: AuctionStatus.OPEN };

    if (after) {
      const decoded = this.cursorService.decode(after);
      if (decoded) {
        // Order by created_at desc, id desc
        // (created_at < cursor.createdAt) OR (created_at == cursor.createdAt AND id < cursor.id)
        // Simplified for now: just created_at < cursor.createdAt for basic proof
        where.createdAt = LessThan(decoded.createdAt);
      }
    }

    const auctions = await this.auctionRepository.find({
      where,
      order: {
        createdAt: 'DESC',
        id: 'DESC',
      },
      take: first + 1, // Fetch one extra to check for next page
    });

    const hasNextPage = auctions.length > first;
    const nodes = hasNextPage ? auctions.slice(0, first) : auctions;

    const edges = nodes.map((node) => ({
      cursor: this.cursorService.encode({ createdAt: node.createdAt, id: node.id }),
      node: this.mapToModel(node),
    }));

    const endCursor = edges.length > 0 ? edges[edges.length - 1].cursor : undefined;

    return {
      edges,
      pageInfo: {
        hasNextPage,
        endCursor,
      },
    };
  }

  async findById(id: string): Promise<AuctionEntity | null> {
    return this.auctionRepository.findOne({ where: { id } });
  }

  mapToModel(entity: AuctionEntity): AuctionModel {
    return {
      id: entity.id,
      status: entity.status,
      sellerId: entity.sellerId,
      createdAt: entity.createdAt,
      currentPrice: Number(entity.currentPrice),
      minBidIncrement: Number(entity.minBidIncrement),
      currentWinnerId: entity.currentWinnerId || undefined,
      bidCount: entity.bidCount,
    };
  }
}
