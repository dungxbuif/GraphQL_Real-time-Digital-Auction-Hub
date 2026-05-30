import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuctionEntity } from './auction.entity';
import { AuctionService } from './auction.service';
import { AuctionResolver, AuctionItemResolver } from './auction.resolver';
import { CursorService } from '@auction/catalog/modules/common/cursor.service';
import { AuctionItemEntity } from '@auction/catalog/modules/item/item.entity';
import { AuctionItemLoader } from '@auction/catalog/modules/item/item.loader';

@Module({
  imports: [TypeOrmModule.forFeature([AuctionEntity, AuctionItemEntity])],
  providers: [AuctionService, AuctionResolver, AuctionItemResolver, CursorService, AuctionItemLoader],
  exports: [AuctionService],
})
export class AuctionModule {}
