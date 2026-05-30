import { createDataSource } from '../shared/src/database/data-source.factory';
import { UserEntity } from './src/modules/user/user.entity';

export default createDataSource(
  'identity',
  [UserEntity],
  __dirname,
);
