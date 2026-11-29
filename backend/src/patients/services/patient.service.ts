import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Response } from '../../commons/response/response.js';
import { deletePhysicalPhoto } from '../../commons/utils/upload.utils.js';
import type { UploadedFileDto } from '../../commons/utils/uploaded-file.dto.js';
import { CreatePatientDto } from '../DTOs/create-patient.dto.js';
import { PatientResponse } from '../DTOs/patient-response.dto.js';
import { UpdatePatientDto } from '../DTOs/update-patient.dto.js';
import {
  PATIENT_REPOSITORY_TOKEN,
  type IPatientRepository,
} from '../interfaces/patient.repository.interface.js';
import type { IPatientService } from '../interfaces/patient.service.interface.js';

@Injectable()
export class PatientService implements IPatientService {
  constructor(
    @Inject(PATIENT_REPOSITORY_TOKEN)
    private readonly patientRepository: IPatientRepository,
  ) {}

  async create(dto: CreatePatientDto): Promise<Response<PatientResponse>> {
    const patient = await this.patientRepository.create({
      nome: dto.nome.trim(),
      cpf: dto.cpf,
    });

    return Response.Created(
      PatientResponse.fromPatient(patient),
      'Paciente cadastrado com sucesso.',
    );
  }

  async getAll(): Promise<Response<PatientResponse[]>> {
    const patients = await this.patientRepository.findAll();
    return Response.Ok(
      patients.map((patient) => PatientResponse.fromPatient(patient)),
      'Pacientes listados com sucesso.',
    );
  }

  async getById(id: string): Promise<Response<PatientResponse>> {
    const patient = await this.patientRepository.findById(id);
    if (!patient) {
      throw new NotFoundException('Paciente não encontrado.');
    }

    return Response.Ok(
      PatientResponse.fromPatient(patient),
      'Paciente encontrado com sucesso.',
    );
  }

  async update(
    id: string,
    dto: UpdatePatientDto,
  ): Promise<Response<PatientResponse>> {
    if (dto.nome === undefined && dto.cpf === undefined) {
      throw new BadRequestException(
        'Informe ao menos o nome ou o CPF para atualizar o paciente.',
      );
    }

    const existingPatient = await this.patientRepository.findById(id);
    if (!existingPatient) {
      throw new NotFoundException('Paciente não encontrado.');
    }

    const patient = await this.patientRepository.update(id, {
      ...(dto.nome !== undefined ? { nome: dto.nome.trim() } : {}),
      ...(dto.cpf !== undefined ? { cpf: dto.cpf } : {}),
    });

    return Response.Ok(
      PatientResponse.fromPatient(patient),
      'Paciente atualizado com sucesso.',
    );
  }

  async updatePhoto(
    id: string,
    file?: UploadedFileDto,
  ): Promise<Response<PatientResponse>> {
    if (!file) {
      throw new BadRequestException('Nenhum arquivo de imagem enviado.');
    }

    const existingPatient = await this.patientRepository.findById(id);
    if (!existingPatient) {
      throw new NotFoundException('Paciente não encontrado.');
    }

    if (existingPatient.fotoUrl) {
      deletePhysicalPhoto(existingPatient.fotoUrl);
    }

    const relativeUrl = `/uploads/${file.filename}`;
    const updated = await this.patientRepository.updatePhoto(id, relativeUrl);

    return Response.Ok(
      PatientResponse.fromPatient(updated),
      'Foto do paciente atualizada com sucesso.',
    );
  }

  async deletePhoto(id: string): Promise<Response<PatientResponse>> {
    const existingPatient = await this.patientRepository.findById(id);
    if (!existingPatient) {
      throw new NotFoundException('Paciente não encontrado.');
    }

    if (existingPatient.fotoUrl) {
      deletePhysicalPhoto(existingPatient.fotoUrl);
    }

    const updated = await this.patientRepository.updatePhoto(id, null);

    return Response.Ok(
      PatientResponse.fromPatient(updated),
      'Foto do paciente removida com sucesso.',
    );
  }

  async delete(id: string): Promise<Response<null>> {
    const existingPatient = await this.patientRepository.findById(id);
    if (!existingPatient) {
      throw new NotFoundException('Paciente não encontrado.');
    }

    await this.patientRepository.anonymize(id);
    return Response.Ok(null, 'Paciente anonimizado com sucesso.');
  }
}
