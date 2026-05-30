import { createDataSource } from '@auction/shared';
import { AuctionEntity } from '@auction/catalog/modules/auction/auction.entity';
import { AuctionItemEntity } from '@auction/catalog/modules/item/item.entity';

export default createDataSource(
  'catalog',
  [AuctionEntity, AuctionItemEntity],
  __dirname,
);
