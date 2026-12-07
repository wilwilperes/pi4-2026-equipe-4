import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Response } from '../../commons/response/response.js';
import { deletePhysicalPhoto } from '../../commons/utils/upload.utils.js';
import type { UploadedFileDto } from '../../commons/utils/uploaded-file.dto.js';
import {
  PROCEDURE_REPOSITORY_TOKEN,
  type IProcedureRepository,
} from '../../procedures/interfaces/procedure.repository.interface.js';
import { CreateProfessionalDto } from '../DTOs/create-professional.dto.js';
import { ProfessionalResponse } from '../DTOs/professional-response.dto.js';
import type { SetRepassRuleDto } from '../DTOs/set-repass-rule.dto.js';
import type { UpdateProfessionalDto } from '../DTOs/update-professional.dto.js';
import {
  PROFESSIONAL_REPOSITORY_TOKEN,
  type IProfessionalRepository,
  type ProfessionalRepassRule,
  type UpdateProfessionalData,
} from '../interfaces/professional.repository.interface.js';
import type {
  IProfessionalService,
  RepassRuleResponse,
} from '../interfaces/professional.service.interface.js';

@Injectable()
export class ProfessionalService implements IProfessionalService {
  constructor(
    @Inject(PROFESSIONAL_REPOSITORY_TOKEN)
    private readonly professionalRepository: IProfessionalRepository,
    @Inject(PROCEDURE_REPOSITORY_TOKEN)
    private readonly procedureRepository: IProcedureRepository,
  ) {}

  private async validateContracts(
    contratos: { procedimentoId: string; porcentagemPadrao: number; porcentagemComInsumoClinica: number }[],
  ): Promise<ProfessionalRepassRule[]> {
    const validatedContracts: ProfessionalRepassRule[] = [];
    const seenProcedures = new Set<string>();

    for (const contract of contratos) {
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

    return validatedContracts;
  }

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
        mensagem: 'O CRO informado já está associado a outro dentista.',
      });
    }

    const validatedContracts = dto.contratos && dto.contratos.length > 0
      ? await this.validateContracts(dto.contratos)
      : [];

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

  async getAllActive(): Promise<Response<ProfessionalResponse[]>> {
    const professionals = await this.professionalRepository.findAllByActive(true);

    return Response.Ok<ProfessionalResponse[]>(
      professionals.map((professional) =>
        ProfessionalResponse.fromProfessional(professional),
      ),
      'Profissionais ativos listados com sucesso.',
    );
  }

  async getAllInactive(): Promise<Response<ProfessionalResponse[]>> {
    const professionals = await this.professionalRepository.findAllByActive(false);

    return Response.Ok<ProfessionalResponse[]>(
      professionals.map((professional) =>
        ProfessionalResponse.fromProfessional(professional),
      ),
      'Profissionais inativos listados com sucesso.',
    );
  }

  async getById(id: string): Promise<Response<ProfessionalResponse>> {
    const professional = await this.professionalRepository.findById(id);
    if (!professional) {
      throw new NotFoundException({
        codigo: 'PROFISSIONAL_NAO_ENCONTRADO',
        mensagem: 'Profissional não encontrado.',
      });
    }

    return Response.Ok<ProfessionalResponse>(
      ProfessionalResponse.fromProfessional(professional),
      'Profissional retornado com sucesso.',
    );
  }

  async update(
    id: string,
    dto: UpdateProfessionalDto,
  ): Promise<Response<ProfessionalResponse>> {
    const professional = await this.professionalRepository.findById(id);
    if (!professional) {
      throw new NotFoundException({
        codigo: 'PROFISSIONAL_NAO_ENCONTRADO',
        mensagem: 'Profissional não encontrado.',
      });
    }

    const updateData: UpdateProfessionalData = {};

    if (dto.nome !== undefined) {
      const trimmedNome = dto.nome.trim();
      if (trimmedNome.length === 0) {
        throw new BadRequestException({
          codigo: 'DADOS_INVALIDOS',
          mensagem: 'O nome do profissional não pode ser vazio.',
        });
      }
      updateData.nome = trimmedNome;
    }

    if (dto.email !== undefined) {
      const trimmedEmail = dto.email.trim();
      if (trimmedEmail !== professional.email) {
        const existingEmail = await this.professionalRepository.findByEmail(trimmedEmail);
        if (existingEmail && existingEmail.id !== id) {
          throw new ConflictException({
            codigo: 'EMAIL_JA_CADASTRADO',
            mensagem: 'Já existe um profissional cadastrado com este e-mail.',
          });
        }
      }
      updateData.email = trimmedEmail;
    }

    if (dto.cro !== undefined) {
      const trimmedCro = dto.cro.trim();
      if (trimmedCro !== professional.cro) {
        const existingCro = await this.professionalRepository.findByCro(trimmedCro);
        if (existingCro && existingCro.id !== id) {
          throw new ConflictException({
            codigo: 'CRO_JA_CADASTRADO',
            mensagem: 'O CRO informado já está associado a outro dentista.',
          });
        }
      }
      updateData.cro = trimmedCro;
    }

    if (dto.especialidade !== undefined) {
      const especialidades = dto.especialidade
        .map((e) => e.trim())
        .filter((e) => e.length > 0);

      if (especialidades.length === 0) {
        throw new BadRequestException({
          codigo: 'DADOS_INVALIDOS',
          mensagem: 'Informe ao menos uma especialidade válida.',
        });
      }
      updateData.especialidade = especialidades;
    }

    if (dto.dadosBancarios !== undefined) {
      updateData.dadosBancarios = dto.dadosBancarios
        ? {
            banco: dto.dadosBancarios.banco?.trim(),
            agencia: dto.dadosBancarios.agencia?.trim(),
            conta: dto.dadosBancarios.conta?.trim(),
            pix: dto.dadosBancarios.pix?.trim(),
          }
        : null;
    }

    if (dto.contratos !== undefined) {
      updateData.contratos = await this.validateContracts(dto.contratos);
    }

    const updated = await this.professionalRepository.update(id, updateData);

    return Response.Ok<ProfessionalResponse>(
      ProfessionalResponse.fromProfessional(updated),
      'Dados do profissional atualizados com sucesso.',
    );
  }

  async deactivate(id: string): Promise<Response<{ id: string; ativo: boolean }>> {
    const professional = await this.professionalRepository.findById(id);
    if (!professional) {
      throw new NotFoundException({
        codigo: 'PROFISSIONAL_NAO_ENCONTRADO',
        mensagem: 'Profissional não encontrado.',
      });
    }

    if (!professional.ativo) {
      throw new UnprocessableEntityException({
        codigo: 'PROFISSIONAL_JA_DESATIVADO',
        mensagem: 'O profissional já se encontra desativado.',
      });
    }

    await this.professionalRepository.updateActive(id, false);

    return Response.Ok(
      { id, ativo: false },
      'Profissional desativado com sucesso.',
    );
  }

  async activate(id: string): Promise<Response<{ id: string; ativo: boolean }>> {
    const professional = await this.professionalRepository.findById(id);
    if (!professional) {
      throw new NotFoundException({
        codigo: 'PROFISSIONAL_NAO_ENCONTRADO',
        mensagem: 'Profissional não encontrado.',
      });
    }

    if (professional.ativo) {
      throw new UnprocessableEntityException({
        codigo: 'PROFISSIONAL_JA_ATIVO',
        mensagem: 'O profissional já se encontra ativo.',
      });
    }

    await this.professionalRepository.updateActive(id, true);

    return Response.Ok(
      { id, ativo: true },
      'Profissional reativado com sucesso.',
    );
  }

  async getRepassRules(
    profissionalId: string,
  ): Promise<Response<RepassRuleResponse[]>> {
    const profissional = await this.professionalRepository.findById(profissionalId);
    if (!profissional) {
      throw new NotFoundException({
        codigo: 'PROFISSIONAL_NAO_ENCONTRADO',
        mensagem: 'Profissional não encontrado.',
      });
    }

    const allProcedures = await this.procedureRepository.findAll();
    const procedureMap = new Map(allProcedures.map((p) => [p.id, p]));

    const rules: RepassRuleResponse[] = (profissional.contratos ?? []).map(
      (regra) => {
        const proc = procedureMap.get(regra.procedimentoId);
        return {
          profissionalId,
          procedimentoId: regra.procedimentoId,
          ...(proc
            ? {
                procedimentoNome: proc.nome,
                valorBase: proc.valorBase,
                procedimentoAtivo: proc.ativo,
              }
            : {}),
          percentualPadrao: regra.porcentagemPadrao,
          percentualComInsumoClinica: regra.porcentagemComInsumoClinica,
          porcentagemPadrao: regra.porcentagemPadrao,
          porcentagemComInsumoClinica: regra.porcentagemComInsumoClinica,
        };
      },
    );

    return Response.Ok(
      rules,
      'Regras de repasse do profissional listadas com sucesso.',
    );
  }

  async setRepassRule(
    profissionalId: string,
    procedimentoId: string,
    dto: SetRepassRuleDto,
  ): Promise<Response<RepassRuleResponse>> {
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
        procedimentoNome: procedimento.nome,
        valorBase: procedimento.valorBase,
        procedimentoAtivo: procedimento.ativo,
        percentualPadrao: dto.percentualPadrao,
        percentualComInsumoClinica: dto.percentualComInsumoClinica,
        porcentagemPadrao: dto.percentualPadrao,
        porcentagemComInsumoClinica: dto.percentualComInsumoClinica,
      },
      'Regra de repasse configurada com sucesso. Serviços já registrados não são alterados.',
    );
  }

  async removeRepassRule(
    profissionalId: string,
    procedimentoId: string,
  ): Promise<
    Response<{
      profissionalId: string;
      procedimentoId: string;
      removido: boolean;
    }>
  > {
    const profissional = await this.professionalRepository.findById(profissionalId);
    if (!profissional) {
      throw new NotFoundException({
        codigo: 'PROFISSIONAL_NAO_ENCONTRADO',
        mensagem: 'Profissional não encontrado.',
      });
    }

    const regraExiste = profissional.contratos.some(
      (regra) => regra.procedimentoId === procedimentoId,
    );
    if (!regraExiste) {
      throw new NotFoundException({
        codigo: 'REGRA_REPASSE_NAO_ENCONTRADA',
        mensagem: 'Regra de repasse não encontrada para este procedimento.',
      });
    }

    const novasRegras = profissional.contratos.filter(
      (regra) => regra.procedimentoId !== procedimentoId,
    );

    await this.professionalRepository.updateRepassRules(profissionalId, novasRegras);

    return Response.Ok(
      {
        profissionalId,
        procedimentoId,
        removido: true,
      },
      'Regra de repasse removida com sucesso. Serviços já registrados não são alterados.',
    );
  }

  async updatePhoto(
    id: string,
    file?: UploadedFileDto,
  ): Promise<Response<ProfessionalResponse>> {
    if (!file) {
      throw new BadRequestException('Nenhum arquivo de imagem enviado.');
    }

    const existingProf = await this.professionalRepository.findById(id);
    if (!existingProf) {
      throw new NotFoundException('Profissional não encontrado.');
    }

    if (existingProf.fotoUrl) {
      deletePhysicalPhoto(existingProf.fotoUrl);
    }

    const relativeUrl = `/uploads/${file.filename}`;
    const updated = await this.professionalRepository.updatePhoto(id, relativeUrl);

    return Response.Ok(
      ProfessionalResponse.fromProfessional(updated),
      'Foto do profissional atualizada com sucesso.',
    );
  }

  async deletePhoto(id: string): Promise<Response<ProfessionalResponse>> {
    const existingProf = await this.professionalRepository.findById(id);
    if (!existingProf) {
      throw new NotFoundException('Profissional não encontrado.');
    }

    if (existingProf.fotoUrl) {
      deletePhysicalPhoto(existingProf.fotoUrl);
    }

    const updated = await this.professionalRepository.updatePhoto(id, null);

    return Response.Ok(
      ProfessionalResponse.fromProfessional(updated),
      'Foto do profissional removida com sucesso.',
    );
  }
}
