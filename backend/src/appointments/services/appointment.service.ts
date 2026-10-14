import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { parseDateBr } from '../../commons/date/date-br.js';
import { roundCurrency } from '../../commons/currency/round-currency.js';
import { Response } from '../../commons/response/response.js';
import { CreateAppointmentDto } from '../DTOs/create-appointment.dto.js';
import { AppointmentResponse } from '../DTOs/appointment-response.dto.js';
import type {
  AppointmentIdentifiers,
  IAppointmentService,
} from '../interfaces/appointment.service.interface.js';
import {
  PROCEDURE_REPOSITORY_TOKEN,
  type IProcedureRepository,
} from '../../procedures/interfaces/procedure.repository.interface.js';
import {
  PROFESSIONAL_REPOSITORY_TOKEN,
  type IProfessionalRepository,
} from '../../professionals/interfaces/professional.repository.interface.js';
import {
  PATIENT_REPOSITORY_TOKEN,
  type IPatientRepository,
} from '../../patients/interfaces/patient.repository.interface.js';
import {
  APPOINTMENT_REPOSITORY_TOKEN,
  type IAppointmentRepository,
} from '../interfaces/appointment.repository.interface.js';

@Injectable()
export class AppointmentService implements IAppointmentService {
  constructor(
    @Inject(APPOINTMENT_REPOSITORY_TOKEN)
    private readonly appointmentRepository: IAppointmentRepository,
    @Inject(PROFESSIONAL_REPOSITORY_TOKEN)
    private readonly professionalRepository: IProfessionalRepository,
    @Inject(PROCEDURE_REPOSITORY_TOKEN)
    private readonly procedureRepository: IProcedureRepository,
    @Inject(PATIENT_REPOSITORY_TOKEN)
    private readonly patientRepository: IPatientRepository,
  ) {}

  async create(
    dto: CreateAppointmentDto,
    atendenteId: string,
    ids: AppointmentIdentifiers,
  ): Promise<Response<AppointmentResponse>> {
    const dataAtendimento = parseDateBr(dto.dataAtendimento);
    if (!dataAtendimento) {
      throw new BadRequestException(
        'Data de atendimento inexistente. Use o formato DD/MM/AAAA.',
      );
    }

    const professional = await this.professionalRepository.findById(
      ids.profissionalId,
    );
    if (!professional) {
      throw new NotFoundException('Profissional não encontrado.');
    }

    const procedure = await this.procedureRepository.findById(
      ids.procedimentoId,
    );
    if (!procedure) {
      throw new NotFoundException('Procedimento não encontrado.');
    }

    const patient = await this.patientRepository.findById(ids.pacienteId);
    if (!patient) {
      throw new NotFoundException('Paciente não encontrado.');
    }

    if (!professional.ativo) {
      throw new UnprocessableEntityException(
        'Profissional inativo não pode receber novos serviços.',
      );
    }
    if (!procedure.ativo) {
      throw new UnprocessableEntityException(
        'Procedimento inativo não pode ser usado em novos serviços.',
      );
    }

    const regra = professional.contratos.find(
      (contrato) => contrato.procedimentoId === ids.procedimentoId,
    );
    if (!regra) {
      throw new UnprocessableEntityException(
        'É necessário configurar o repasse do profissional para este procedimento.',
      );
    }

    const percentualAplicado = dto.insumosClinica
      ? regra.porcentagemComInsumoClinica
      : regra.porcentagemPadrao;
    const valorLiquido = roundCurrency(
      dto.valorBruto - (dto.valorBruto * dto.taxaDesconto) / 100,
    );
    const valorProfissional = roundCurrency(
      (valorLiquido * percentualAplicado) / 100,
    );

    const appointment = await this.appointmentRepository.create({
      dataAtendimento,
      profissionalId: professional.id,
      procedimentoId: procedure.id,
      procedimentoNome: procedure.nome,
      atendenteId,
      pacienteId: patient.id,
      pacienteNome: patient.nome,
      pacienteCpf: patient.cpf,
      pacienteTipo: dto.pacienteTipo,
      formaPagamento: dto.formaPagamento,
      valorBruto: dto.valorBruto,
      taxaDesconto: dto.taxaDesconto,
      usouInsumosClinica: dto.insumosClinica,
      percentualProfissional: percentualAplicado,
      valorProfissional,
      valorClinica: roundCurrency(valorLiquido - valorProfissional),
    });

    return Response.Created<AppointmentResponse>(
      AppointmentResponse.fromAppointment(appointment, professional.nome),
      'Serviço registrado com sucesso.',
    );
  }
}
