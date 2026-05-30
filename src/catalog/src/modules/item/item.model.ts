import { ObjectType, Field, ID, Directive } from '@nestjs/graphql';
import { AuctionModel } from '../auction/auction.model';

@ObjectType()
@Directive('@key(fields: "id")')
export class AuctionItemModel {
  @Field(() => ID)
  id!: string;

  @Field()
  auctionId!: string;

  @Field()
  title!: string;

  @Field()
  description!: string;

  @Field()
  startingPrice!: number;

  @Field(() => AuctionModel, { nullable: true })
  auction?: any;
}
