import { Inject, Injectable } from '@nestjs/common';
import { Response } from '../../commons/response/response.js';
import { ProfessionalResponse } from '../DTOs/professional-response.dto.js';
import {
  PROFESSIONAL_REPOSITORY_TOKEN,
  type IProfessionalRepository,
} from '../interfaces/professional.repository.interface.js';
import type { IProfessionalService } from '../interfaces/professional.service.interface.js';

@Injectable()
export class ProfessionalService implements IProfessionalService {
  constructor(
    @Inject(PROFESSIONAL_REPOSITORY_TOKEN)
    private readonly professionalRepository: IProfessionalRepository,
  ) {}

  async getAll(): Promise<Response<ProfessionalResponse[]>> {
    const professionals = await this.professionalRepository.findAll();

    return Response.Ok<ProfessionalResponse[]>(
      professionals.map((professional) =>
        ProfessionalResponse.fromProfessional(professional),
      ),
      'Profissionais listados com sucesso.',
    );
  }
}
