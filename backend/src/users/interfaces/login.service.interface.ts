import { Response } from '../../commons/response/response.js';
import { LoginDto } from '../DTOs/login.dto.js';
import { LoginResponse } from '../DTOs/login-response.dto.js';

export const LOGIN_SERVICE_TOKEN = Symbol('ILoginService');

export interface ILoginService {
  login(dto: LoginDto, ip?: string): Promise<Response<LoginResponse>>;
}
