import { UserModule } from '@auction/identity/modules/user/user.module';
import { DatabaseModule, depthLimit } from '@auction/shared';
import { ApolloFederationDriver, ApolloFederationDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { join } from 'path';

@Module({
  imports: [
    DatabaseModule.register('identity'),
    GraphQLModule.forRoot<ApolloFederationDriverConfig>({
      driver: ApolloFederationDriver,
      autoSchemaFile: {
        federation: 2,
        path: join(__dirname, '..', 'schema.graphql'),
      },
      validationRules: [depthLimit(5)],
    }),
    UserModule,
  ],
})
export class AppModule {}