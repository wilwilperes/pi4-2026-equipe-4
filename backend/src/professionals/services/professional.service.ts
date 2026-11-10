import {
  BadRequestException,
  ConflictException,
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
import { CreateProfessionalDto } from '../DTOs/create-professional.dto.js';
import { ProfessionalResponse } from '../DTOs/professional-response.dto.js';
import type { SetRepassRuleDto } from '../DTOs/set-repass-rule.dto.js';
import {
  PROFESSIONAL_REPOSITORY_TOKEN,
  type IProfessionalRepository,
  type ProfessionalRepassRule,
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

  async create(dto: CreateProfessionalDto): Promise<Response<ProfessionalResponse>> {
    const existing = await this.professionalRepository.findByEmail(dto.email.trim());
    if (existing) {
      throw new ConflictException({
        codigo: 'EMAIL_JA_CADASTRADO',
        mensagem: 'Já existe um profissional cadastrado com este e-mail.',
      });
    }

    const existingCro = await this.professionalRepository.findByCro(dto.cro.trim());
    if (existingCro) {
      throw new ConflictException({
        codigo: 'CRO_JA_CADASTRADO',
        mensagem: 'CRO já associado a outro dentista.',
      });
    }

    const validatedContracts: ProfessionalRepassRule[] = [];
    if (dto.contratos && dto.contratos.length > 0) {
      const seenProcedures = new Set<string>();

      for (const contract of dto.contratos) {
        if (seenProcedures.has(contract.procedimentoId)) {
          throw new BadRequestException({
            codigo: 'PROCEDIMENTO_DUPLICADO',
            mensagem: `Procedimento duplicado na lista de contratos: ${contract.procedimentoId}.`,
          });
        }
        seenProcedures.add(contract.procedimentoId);

        const procedure = await this.procedureRepository.findById(contract.procedimentoId);
        if (!procedure) {
          throw new NotFoundException({
            codigo: 'PROCEDIMENTO_NAO_ENCONTRADO',
            mensagem: `Procedimento não encontrado: ${contract.procedimentoId}.`,
          });
        }
        if (!procedure.ativo) {
          throw new UnprocessableEntityException({
            codigo: 'PROCEDIMENTO_INATIVO',
            mensagem: `Procedimento inativo não pode ser vinculado a contratos: ${procedure.nome}.`,
          });
        }

        validatedContracts.push({
          procedimentoId: contract.procedimentoId,
          porcentagemPadrao: contract.porcentagemPadrao,
          porcentagemComInsumoClinica: contract.porcentagemComInsumoClinica,
        });
      }
    }

    const especialidades = dto.especialidade
      .map((e) => e.trim())
      .filter((e) => e.length > 0);

    if (especialidades.length === 0) {
      throw new BadRequestException({
        codigo: 'DADOS_INVALIDOS',
        mensagem: 'Informe ao menos uma especialidade válida.',
      });
    }

    const professional = await this.professionalRepository.create({
      nome: dto.nome.trim(),
      email: dto.email.trim(),
      cro: dto.cro.trim(),
      especialidade: especialidades,
      dadosBancarios: dto.dadosBancarios
        ? {
            banco: dto.dadosBancarios.banco?.trim(),
            agencia: dto.dadosBancarios.agencia?.trim(),
            conta: dto.dadosBancarios.conta?.trim(),
            pix: dto.dadosBancarios.pix?.trim(),
          }
        : undefined,
      contratos: validatedContracts,
    });

    return Response.Created<ProfessionalResponse>(
      ProfessionalResponse.fromProfessional(professional),
      'Profissional cadastrado com sucesso.',
    );
  }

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
