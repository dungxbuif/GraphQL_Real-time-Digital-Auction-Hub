import { Module } from '@nestjs/common';
import { DatabaseModule } from '@auction/shared';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloFederationDriver, ApolloFederationDriverConfig } from '@nestjs/apollo';
import { AuctionModule } from '@auction/catalog/modules/auction/auction.module';

@Module({
  imports: [
    DatabaseModule.register('catalog'),
    GraphQLModule.forRoot<ApolloFederationDriverConfig>({
      driver: ApolloFederationDriver,
      autoSchemaFile: {
        federation: 2,
      },
    }),
    AuctionModule,
  ],
})
export class AppModule {}
