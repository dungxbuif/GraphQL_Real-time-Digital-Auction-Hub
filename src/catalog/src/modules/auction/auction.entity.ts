import { AuctionStatus } from '@auction/catalog/common/enum';
import { AuctionItemEntity } from '@auction/catalog/modules/item/item.entity';
import { Column, CreateDateColumn, Entity, OneToOne, PrimaryGeneratedColumn } from 'typeorm';



@Entity({ schema: 'catalog', name: 'auctions' })
export class AuctionEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'text', default: AuctionStatus.OPEN })
  status: AuctionStatus = AuctionStatus.OPEN;

  @Column({ name: 'seller_id' })
  sellerId!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @OneToOne('AuctionItemEntity', 'auction')
  item?: any; // Use any or a separate interface to avoid circular import if needed
}
