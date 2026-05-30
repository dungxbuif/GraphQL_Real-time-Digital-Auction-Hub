import { AuctionStatus } from '@auction/catalog/common/enum';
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

  @Column('decimal', { name: 'current_price', default: 0, transformer: {
    to: (value: number) => value,
    from: (value: string) => Number(value)
  }})
  currentPrice: number = 0;

  @Column('decimal', { name: 'min_bid_increment', default: 0, transformer: {
    to: (value: number) => value,
    from: (value: string) => Number(value)
  }})
  minBidIncrement: number = 0;

  @Column({ name: 'current_winner_id', nullable: true })
  currentWinnerId?: string | null;

  @Column('int', { name: 'bid_count', default: 0 })
  bidCount: number = 0;

  @OneToOne('AuctionItemEntity', 'auction')
  item?: any; // Use any or a separate interface to avoid circular import if needed
}
