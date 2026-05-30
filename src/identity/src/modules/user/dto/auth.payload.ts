import { Field, ObjectType } from '@nestjs/graphql';
import { UserModel } from '@auction/identity/modules/user/user.model';

@ObjectType()
export class AuthPayload {
  @Field()
  accessToken!: string;

  @Field(() => UserModel)
  user!: UserModel;
}
