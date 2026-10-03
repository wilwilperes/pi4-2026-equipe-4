import { ApiProperty } from '@nestjs/swagger';
import { UserResponse } from './user-response.dto.js';

export class LoginResponse {
  @ApiProperty()
  token: string;

  @ApiProperty({ type: UserResponse })
  user: UserResponse;
}
