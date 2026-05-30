import { UseGuards } from '@nestjs/common';
import { Args, Context, Mutation, Parent, Query, ResolveField, Resolver, ResolveReference } from '@nestjs/graphql';
import { GqlAuthGuard } from '@auction/identity/modules/auth/gql-auth.guard';
import { UserRole } from '@auction/identity/common/enum';
import { AuthPayload } from '@auction/identity/modules/user/dto/auth.payload';
import { LoginInput } from '@auction/identity/modules/user/dto/login.input';
import { RegisterInput } from '@auction/identity/modules/user/dto/register.input';
import { UserModel } from '@auction/identity/modules/user/user.model';
import { UserService } from '@auction/identity/modules/user/user.service';

@Resolver(() => UserModel)
export class UserResolver {
  constructor(private readonly userService: UserService) {}

  @Mutation(() => AuthPayload)
  async register(@Args('input') input: RegisterInput): Promise<AuthPayload> {
    return this.userService.register(input);
  }

  @Mutation(() => AuthPayload)
  async login(@Args('input') input: LoginInput): Promise<AuthPayload> {
    return this.userService.login(input);
  }

  @Query(() => UserModel, { nullable: true })
  @UseGuards(GqlAuthGuard)
  async me(@Context() ctx: any): Promise<UserModel | null> {
    const userPayload = ctx.req.user;
    if (!userPayload) {
      return null;
    }
    const user = await this.userService.findById(userPayload.sub);
    return user ? this.userService.mapToModel(user) : null;
  }

  @ResolveField(() => String, { nullable: true })
  @UseGuards(GqlAuthGuard)
  async email(@Parent() user: UserModel, @Context() ctx: any): Promise<string | null> {
    const userPayload = ctx.req.user;
    if (!userPayload) {
      return null;
    }

    if (userPayload.sub === user.id || userPayload.roles.includes(UserRole.ADMIN)) {
      return user.email || null;
    }

    return null;
  }

  @ResolveReference()
  async resolveReference(reference: { __typename: string; id: string }): Promise<UserModel | null> {
    const user = await this.userService.findById(reference.id);
    return user ? this.userService.mapToModel(user) : null;
  }
}
