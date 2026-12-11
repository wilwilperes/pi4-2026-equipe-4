import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ParseMongoIdPipe } from '../../commons/pipes/parse-mongo-id.pipe.js';
import type { Response } from '../../commons/response/response.js';
import {
  UPLOADS_DIR,
  ensureUploadsDirs,
  generatePhotoFilename,
  imageFileFilter,
} from '../../commons/utils/upload.utils.js';
import type { UploadedFileDto } from '../../commons/utils/uploaded-file.dto.js';
import { AdminGuard } from '../guards/admin.guard.js';
import { CreateUserDto } from '../DTOs/create-user.dto.js';
import { DeactivateUserParamsDto } from '../DTOs/deactivate-user.params.dto.js';
import { ReactivateUserParamsDto } from '../DTOs/reactivate-user.params.dto.js';
import { UpdateUserDto } from '../DTOs/update-user.dto.js';
import { UserResponse } from '../DTOs/user-response.dto.js';
import { ADMIN_SERVICE_TOKEN } from '../interfaces/admin.service.interface.js';
import type { IAdminService } from '../interfaces/admin.service.interface.js';

@ApiTags('Administrador')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(
    @Inject(ADMIN_SERVICE_TOKEN) private readonly adminService: IAdminService,
  ) {}

  @Post('create-user')
  @ApiResponse({ status: 201, description: 'Usuário criado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados de entrada inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem criar usuários.' })
  @ApiResponse({ status: 409, description: 'Já existe um usuário cadastrado com este e-mail.' })
  async createUser(
    @Body() dto: CreateUserDto,
  ): Promise<Response<UserResponse>> {
    return this.adminService.createUser(dto);
  }

  @Get('getall-users')
  @ApiResponse({ status: 200, description: 'Lista de usuários retornada com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem listar usuários.' })
  async getAllUsers(): Promise<Response<UserResponse[]>> {
    return this.adminService.getAllUsers();
  }

  @Patch('update-user/:id')
  @ApiParam({ name: 'id', description: 'ObjectId do usuário' })
  @ApiResponse({ status: 200, description: 'Dados do usuário atualizados com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados de entrada inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem atualizar usuários.' })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado.' })
  async updateUser(
    @Param('id', new ParseMongoIdPipe('id')) id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<Response<UserResponse>> {
    return this.adminService.updateUser(id, dto);
  }

  @Patch('deactivate-user/:id')
  @ApiParam({ name: 'id', description: 'ObjectId do usuário' })
  @ApiResponse({ status: 200, description: 'Usuário desativado com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem desativar usuários.' })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado.' })
  @ApiResponse({ status: 422, description: 'Usuário já está inativo.' })
  async deactivateUser(
    @Param() params: DeactivateUserParamsDto,
  ): Promise<Response<UserResponse>> {
    return this.adminService.deactivateUser(params.id);
  }

  @Patch('reactivate-user/:id')
  @ApiParam({ name: 'id', description: 'ObjectId do usuário' })
  @ApiResponse({ status: 200, description: 'Usuário reativado com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem reativar usuários.' })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado.' })
  async reactivateUser(
    @Param() params: ReactivateUserParamsDto,
  ): Promise<Response<UserResponse>> {
    return this.adminService.reactivateUser(params.id);
  }

  @Post('upload-user-photo/:id')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req: unknown, _file: unknown, cb: (error: Error | null, destination: string) => void) => {
          ensureUploadsDirs();
          cb(null, UPLOADS_DIR);
        },
        filename: (req: any, file: any, cb: (error: Error | null, filename: string) => void) => {
          cb(null, generatePhotoFilename('user', req.params.id, file.originalname));
        },
      }),
      fileFilter: imageFileFilter as any,
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiParam({ name: 'id', description: 'ObjectId do usuário' })
  @ApiResponse({ status: 200, description: 'Foto do usuário atualizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Arquivo inválido ou ausente.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem alterar fotos de usuários.' })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado.' })
  async uploadPhoto(
    @Param('id', new ParseMongoIdPipe('id')) id: string,
    @UploadedFile() file: UploadedFileDto,
  ): Promise<Response<UserResponse>> {
    return this.adminService.updatePhoto(id, file);
  }

  @Delete('remove-user-photo/:id')
  @ApiParam({ name: 'id', description: 'ObjectId do usuário' })
  @ApiResponse({ status: 200, description: 'Foto do usuário removida com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem remover fotos de usuários.' })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado.' })
  async removePhoto(
    @Param('id', new ParseMongoIdPipe('id')) id: string,
  ): Promise<Response<UserResponse>> {
    return this.adminService.deletePhoto(id);
  }
}
