import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Paciente, Profissional, StatusSolicitacaoLgpd, TipoTitularLgpd, Usuario } from '@prisma/client';
import { Response } from '../../commons/response/response.js';
import {
  PATIENT_REPOSITORY_TOKEN,
  type IPatientRepository,
} from '../../patients/interfaces/patient.repository.interface.js';
import {
  PROFESSIONAL_REPOSITORY_TOKEN,
  type IProfessionalRepository,
} from '../../professionals/interfaces/professional.repository.interface.js';
import {
  USER_REPOSITORY_TOKEN,
  type IUserRepository,
} from '../../users/interfaces/user.repository.interface.js';
import type { CreateLgpdRequestDto } from '../DTOs/create-lgpd-request.dto.js';
import {
  SolicitacaoLgpdResponse,
  TitularDataResponse,
} from '../DTOs/lgpd-response.dto.js';
import {
  LGPD_REPOSITORY_TOKEN,
  type ILgpdRepository,
} from '../interfaces/lgpd.repository.interface.js';
import type { ILgpdService } from '../interfaces/lgpd.service.interface.js';

@Injectable()
export class LgpdService implements ILgpdService {
  constructor(
    @Inject(LGPD_REPOSITORY_TOKEN)
    private readonly lgpdRepository: ILgpdRepository,

    @Inject(PATIENT_REPOSITORY_TOKEN)
    private readonly patientRepository: IPatientRepository,

    @Inject(PROFESSIONAL_REPOSITORY_TOKEN)
    private readonly professionalRepository: IProfessionalRepository,

    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: IUserRepository,
  ) {}

  async localizarTitular(
    id: string,
    tipoTitular: TipoTitularLgpd,
  ): Promise<Response<TitularDataResponse>> {
    let resultado;
    if (tipoTitular === 'PACIENTE') {
      resultado = await this.lgpdRepository.findPacienteWithServicosCount(id);
    } else if (tipoTitular === 'PROFISSIONAL') {
      resultado = await this.lgpdRepository.findProfissionalWithServicosCount(id);
    } else {
      resultado = await this.lgpdRepository.findUsuarioWithServicosCount(id);
    }

    if (!resultado) {
      throw new NotFoundException(
        'Não existem dados pessoais correspondentes a este titular.',
      );
    }

    const { titular, servicosCount } = resultado;
    const response = new TitularDataResponse();
    response.id = titular.id;
    response.tipo = tipoTitular;
    response.anonimizado = titular.anonimizado;
    response.servicosCount = servicosCount;
    response.fotoUrl = titular.fotoUrl ?? null;

    if (tipoTitular === 'PACIENTE') {
      const paciente = titular as Paciente;
      response.nome = paciente.nome;
      response.cpf = paciente.cpf;
      response.email = null;
      response.cro = null;
    } else if (tipoTitular === 'PROFISSIONAL') {
      const profissional = titular as Profissional;
      response.nome = profissional.nome;
      response.cpf = null;
      response.email = profissional.email;
      response.cro = profissional.cro;
    } else {
      const usuario = titular as Usuario;
      response.nome = usuario.nome;
      response.cpf = null;
      response.email = usuario.email;
      response.cro = null;
    }

    return Response.Ok(response, 'Titular localizado com sucesso.');
  }

  async criarSolicitacao(
    dto: CreateLgpdRequestDto,
    solicitanteId: string,
  ): Promise<Response<SolicitacaoLgpdResponse>> {
    await this.localizarTitular(dto.titularId, dto.tipoTitular);

    const solicitacao = await this.lgpdRepository.createSolicitacao({
      tipoTitular: dto.tipoTitular,
      tipo: dto.tipo,
      solicitanteId,
      ...(dto.tipoTitular === 'PACIENTE'
        ? { pacienteId: dto.titularId }
        : dto.tipoTitular === 'PROFISSIONAL'
          ? { profissionalId: dto.titularId }
          : { usuarioId: dto.titularId }),
    });

    return Response.Created(
      SolicitacaoLgpdResponse.fromSolicitacao(solicitacao, dto.titularId),
      'Solicitação LGPD criada com sucesso.',
    );
  }

  async listarSolicitacoes(
    filtroStatus?: StatusSolicitacaoLgpd,
  ): Promise<Response<SolicitacaoLgpdResponse[]>> {
    const solicitacoes =
      await this.lgpdRepository.findAllSolicitacoes(filtroStatus);

    const items = solicitacoes.map((s) => {
      const titularId =
        s.pacienteId ?? s.profissionalId ?? s.usuarioId ?? '';
      return SolicitacaoLgpdResponse.fromSolicitacao(s, titularId);
    });

    return Response.Ok(items, 'Solicitações listadas com sucesso.');
  }

  async concluirSolicitacao(
    solicitacaoId: string,
    adminId: string,
  ): Promise<Response<SolicitacaoLgpdResponse>> {
    const solicitacao =
      await this.lgpdRepository.findSolicitacaoById(solicitacaoId);
    if (!solicitacao) {
      throw new NotFoundException('Solicitação LGPD não encontrada.');
    }
    if (solicitacao.status !== 'PENDENTE') {
      throw new BadRequestException(
        'Apenas solicitações com status PENDENTE podem ser concluídas.',
      );
    }

    const titularId =
      solicitacao.pacienteId ?? solicitacao.profissionalId ?? solicitacao.usuarioId ?? '';
    const tipoTitular = solicitacao.tipoTitular;

    let resultado: string;

    switch (solicitacao.tipo) {
      case 'EXPORTACAO': {
        const dadosExportados = await this.exportarDadosTitular(titularId, tipoTitular);
        resultado = JSON.stringify(dadosExportados);
        break;
      }

      case 'CORRECAO': {
        resultado = 'Correção registrada pelo administrador.';
        break;
      }

      case 'ELIMINACAO': {
        let contagem;
        if (tipoTitular === 'PACIENTE') {
          contagem = await this.lgpdRepository.findPacienteWithServicosCount(titularId);
        } else if (tipoTitular === 'PROFISSIONAL') {
          contagem = await this.lgpdRepository.findProfissionalWithServicosCount(titularId);
        } else {
          contagem = await this.lgpdRepository.findUsuarioWithServicosCount(titularId);
        }

        if (!contagem) {
          throw new NotFoundException(
            'Não existem dados pessoais correspondentes a este titular.',
          );
        }

        if (contagem.servicosCount === 0) {
          if (tipoTitular === 'PACIENTE') {
            await this.lgpdRepository.deletePaciente(titularId);
          } else if (tipoTitular === 'PROFISSIONAL') {
            await this.lgpdRepository.deleteProfissional(titularId);
          } else {
            await this.lgpdRepository.deleteUsuario(titularId);
          }
          resultado = 'Dados eliminados integralmente.';
        } else {
          await this.anonimizarTitular(titularId, tipoTitular);
          resultado =
            'Eliminação parcial: dados financeiros preservados, dados pessoais anonimizados.';
        }
        break;
      }

      case 'ANONIMIZACAO': {
        await this.anonimizarTitular(titularId, tipoTitular);
        resultado = 'Dados pessoais anonimizados.';
        break;
      }
    }

    await this.lgpdRepository.createLogAuditoria({
      usuarioId: adminId,
      acao: `LGPD_${solicitacao.tipo}`,
      registroTipo: tipoTitular,
      registroId: titularId,
      detalhes: `Solicitação ${solicitacaoId} concluída. Resultado: ${resultado}`,
    });

    const atualizada = await this.lgpdRepository.updateSolicitacaoStatus(
      solicitacaoId,
      'CONCLUIDA',
      resultado,
    );

    return Response.Ok(
      SolicitacaoLgpdResponse.fromSolicitacao(atualizada, titularId),
      'Solicitação concluída com sucesso.',
    );
  }

  async indeferirSolicitacao(
    solicitacaoId: string,
    adminId: string,
  ): Promise<Response<SolicitacaoLgpdResponse>> {
    const solicitacao =
      await this.lgpdRepository.findSolicitacaoById(solicitacaoId);
    if (!solicitacao) {
      throw new NotFoundException('Solicitação LGPD não encontrada.');
    }
    if (solicitacao.status !== 'PENDENTE') {
      throw new BadRequestException(
        'Apenas solicitações com status PENDENTE podem ser indeferidas.',
      );
    }

    const titularId =
      solicitacao.pacienteId ?? solicitacao.profissionalId ?? solicitacao.usuarioId ?? '';

    await this.lgpdRepository.createLogAuditoria({
      usuarioId: adminId,
      acao: 'LGPD_INDEFERIMENTO',
      registroTipo: solicitacao.tipoTitular,
      registroId: titularId,
      detalhes: `Solicitação ${solicitacaoId} indeferida.`,
    });

    const atualizada = await this.lgpdRepository.updateSolicitacaoStatus(
      solicitacaoId,
      'INDEFERIDA',
    );

    return Response.Ok(
      SolicitacaoLgpdResponse.fromSolicitacao(atualizada, titularId),
      'Solicitação indeferida com sucesso.',
    );
  }

  private async anonimizarTitular(
    titularId: string,
    tipoTitular: TipoTitularLgpd,
  ): Promise<void> {
    if (tipoTitular === 'PACIENTE') {
      await this.patientRepository.anonymize(titularId);
      await this.lgpdRepository.anonymizePacienteSnapshots(titularId);
    } else if (tipoTitular === 'PROFISSIONAL') {
      await this.professionalRepository.anonymize(titularId);
    } else {
      await this.userRepository.anonymize(titularId);
    }
  }

  private async exportarDadosTitular(
    titularId: string,
    tipoTitular: TipoTitularLgpd,
  ): Promise<Record<string, unknown>> {
    if (tipoTitular === 'PACIENTE') {
      const paciente = await this.patientRepository.findById(titularId);
      if (!paciente) return { titular: null };
      return {
        titular: {
          tipo: 'PACIENTE',
          id: paciente.id,
          nome: paciente.nome,
          cpf: paciente.cpf,
          fotoUrl: paciente.fotoUrl ?? null,
          criadoEm: paciente.criadoEm,
        },
      };
    } else if (tipoTitular === 'PROFISSIONAL') {
      const profissional = await this.professionalRepository.findById(titularId);
      if (!profissional) return { titular: null };
      return {
        titular: {
          tipo: 'PROFISSIONAL',
          id: profissional.id,
          nome: profissional.nome,
          email: profissional.email,
          cro: profissional.cro,
          fotoUrl: profissional.fotoUrl ?? null,
          especialidade: profissional.especialidade,
          criadoEm: profissional.criadoEm,
        },
      };
    } else {
      const usuario = await this.userRepository.findById(titularId);
      if (!usuario) return { titular: null };
      return {
        titular: {
          tipo: 'USUARIO',
          id: usuario.id,
          nome: usuario.nome,
          email: usuario.email,
          fotoUrl: usuario.fotoUrl ?? null,
          funcoes: usuario.funcoes,
          criadoEm: usuario.criadoEm,
        },
      };
    }
  }
}
