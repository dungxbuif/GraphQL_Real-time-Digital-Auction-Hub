import { Directive, Field, ID, ObjectType, registerEnumType } from '@nestjs/graphql';
import { UserRole } from '@auction/identity/common/enum';

registerEnumType(UserRole, { name: 'UserRole' });

@ObjectType('User')
@Directive('@key(fields: "id")')
export class UserModel {
  @Field(() => ID)
  id!: string;

  @Field({ nullable: true })
  email?: string;

  @Field()
  displayName!: string;

  @Field(() => [UserRole])
  roles!: UserRole[];

  @Field()
  createdAt!: Date;
}
