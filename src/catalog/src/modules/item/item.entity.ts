import { Column, Entity, PrimaryGeneratedColumn, OneToOne, JoinColumn } from 'typeorm';
import { AuctionEntity } from '@auction/catalog/modules/auction/auction.entity';

@Entity({ schema: 'catalog', name: 'auction_items' })
export class AuctionItemEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'auction_id' })
  auctionId!: string;

  @Column()
  title!: string;

  @Column('text')
  description!: string;

  @Column('decimal', { name: 'starting_price' })
  startingPrice!: number;

  @OneToOne('AuctionEntity', 'item')
  @JoinColumn({ name: 'auction_id' })
  auction?: any;
}
