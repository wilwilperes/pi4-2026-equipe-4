import {
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Response } from '../../commons/response/response.js';
import {
  PROCEDURE_REPOSITORY_TOKEN,
  type IProcedureRepository,
} from '../../procedures/interfaces/procedure.repository.interface.js';
import { ProfessionalResponse } from '../DTOs/professional-response.dto.js';
import type { SetRepassRuleDto } from '../DTOs/set-repass-rule.dto.js';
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
    @Inject(PROCEDURE_REPOSITORY_TOKEN)
    private readonly procedureRepository: IProcedureRepository,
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

  async setRepassRule(
    profissionalId: string,
    procedimentoId: string,
    dto: SetRepassRuleDto,
  ): Promise<
    Response<{
      profissionalId: string;
      procedimentoId: string;
      percentualPadrao: number;
      percentualComInsumoClinica: number;
    }>
  > {
    const profissional = await this.professionalRepository.findById(profissionalId);
    if (!profissional) {
      throw new NotFoundException({
        codigo: 'PROFISSIONAL_NAO_ENCONTRADO',
        mensagem: 'Profissional não encontrado.',
      });
    }

    const procedimento = await this.procedureRepository.findById(procedimentoId);
    if (!procedimento) {
      throw new NotFoundException({
        codigo: 'PROCEDIMENTO_NAO_ENCONTRADO',
        mensagem: 'Procedimento não encontrado.',
      });
    }

    if (!profissional.ativo || !procedimento.ativo) {
      throw new UnprocessableEntityException({
        codigo: !profissional.ativo ? 'PROFISSIONAL_INATIVO' : 'PROCEDIMENTO_INATIVO',
        mensagem: 'Não é possível configurar repasse para profissional ou procedimento inativo.',
      });
    }

    // Upsert da regra por procedimento: mantém as regras dos outros procedimentos.
    const regrasExistentes = profissional.contratos.filter(
      (regra) => regra.procedimentoId !== procedimentoId,
    );
    regrasExistentes.push({
      procedimentoId,
      porcentagemPadrao: dto.percentualPadrao,
      porcentagemComInsumoClinica: dto.percentualComInsumoClinica,
    });

    await this.professionalRepository.updateRepassRules(profissionalId, regrasExistentes);

    return Response.Ok(
      {
        profissionalId,
        procedimentoId,
        percentualPadrao: dto.percentualPadrao,
        percentualComInsumoClinica: dto.percentualComInsumoClinica,
      },
      'Regra de repasse configurada com sucesso. Serviços já registrados não são alterados.',
    );
  }
}
