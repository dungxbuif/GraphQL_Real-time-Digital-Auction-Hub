import { AuctionStatus } from '@auction/catalog/common/enum';
import { Directive, Field, ID, ObjectType, registerEnumType } from '@nestjs/graphql';
import { AuctionItemModel } from '../item/item.model';

registerEnumType(AuctionStatus, { name: 'AuctionStatus' });

@ObjectType()
@Directive('@extends')
@Directive('@key(fields: "id")')
export class User {
  @Field(() => ID)
  @Directive('@external')
  id!: string;
}

@ObjectType('Auction')
@Directive('@key(fields: "id")')
export class AuctionModel {
  @Field(() => ID)
  id!: string;

  @Field(() => AuctionStatus)
  status!: AuctionStatus;

  @Field()
  sellerId!: string;

  @Field()
  createdAt!: Date;

  @Field()
  currentPrice!: number;

  @Field()
  minBidIncrement!: number;

  @Field({ nullable: true })
  currentWinnerId?: string;

  @Field()
  bidCount!: number;

  @Field(() => AuctionItemModel)
  item?: AuctionItemModel;

  @Field(() => User)
  seller?: User;
}

@ObjectType()
export class AuctionEdge {
  @Field()
  cursor!: string;

  @Field(() => AuctionModel)
  node!: AuctionModel;
}

@ObjectType()
export class PageInfo {
  @Field()
  hasNextPage!: boolean;

  @Field({ nullable: true })
  endCursor?: string;
}

@ObjectType()
export class AuctionConnection {
  @Field(() => [AuctionEdge])
  edges!: AuctionEdge[];

  @Field(() => PageInfo)
  pageInfo!: PageInfo;
}
