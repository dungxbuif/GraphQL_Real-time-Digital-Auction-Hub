import { Module } from '@nestjs/common';
import { DatabaseModule, depthLimit } from '@auction/shared';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloFederationDriver, ApolloFederationDriverConfig } from '@nestjs/apollo';
import { AuctionModule } from '@auction/catalog/modules/auction/auction.module';
import { join } from 'path';

@Module({
  imports: [
    DatabaseModule.register('catalog'),
    GraphQLModule.forRoot<ApolloFederationDriverConfig>({
      driver: ApolloFederationDriver,
      autoSchemaFile: {
        federation: 2,
        path: join(__dirname, '..', 'schema.graphql'),
      },
      validationRules: [depthLimit(5)],
    }),
    AuctionModule,
  ],
})
export class AppModule {}
