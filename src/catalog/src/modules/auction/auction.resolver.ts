import { Args, Parent, Query, ResolveField, Resolver, ResolveReference } from '@nestjs/graphql';
import { AuctionModel, AuctionConnection, User } from './auction.model';
import { AuctionService } from './auction.service';
import { AuctionItemLoader } from '@auction/catalog/modules/item/item.loader';
import { AuctionItemModel } from '@auction/catalog/modules/item/item.model';

@Resolver(() => AuctionModel)
export class AuctionResolver {
  constructor(
    private readonly auctionService: AuctionService,
    private readonly itemLoader: AuctionItemLoader,
  ) {}

  @Query(() => AuctionConnection)
  async auctionsList(
    @Args('first', { nullable: true, defaultValue: 10 }) first: number,
    @Args('after', { nullable: true }) after?: string,
  ): Promise<AuctionConnection> {
    return this.auctionService.findAll(first, after);
  }

  @ResolveField(() => AuctionItemModel)
  async item(@Parent() auction: AuctionModel): Promise<AuctionItemModel | null> {
    const item = await this.itemLoader.loader.load(auction.id);
    if (!item) return null;
    
    return {
      id: item.id,
      auctionId: item.auctionId,
      title: item.title,
      description: item.description,
      startingPrice: Number(item.startingPrice),
    };
  }

  @ResolveField(() => User)
  seller(@Parent() auction: AuctionModel): any {
    return { __typename: 'User', id: auction.sellerId };
  }

  @ResolveReference()
  async resolveReference(reference: { __typename: string; id: string }): Promise<AuctionModel | null> {
    const auction = await this.auctionService.findById(reference.id);
    return auction ? this.auctionService.mapToModel(auction) : null;
  }
}

@Resolver(() => AuctionItemModel)
export class AuctionItemResolver {
  constructor(private readonly auctionService: AuctionService) {}

  @ResolveField(() => AuctionModel)
  async auction(@Parent() item: AuctionItemModel): Promise<AuctionModel | null> {
    const auction = await this.auctionService.findById(item.auctionId);
    return auction ? this.auctionService.mapToModel(auction) : null;
  }
}
