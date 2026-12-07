import { ApiProperty } from '@nestjs/swagger';
import type { Paciente } from '@prisma/client';

export class PatientResponse {
  @ApiProperty({ example: '67d9d0c0e6f6b9c2a1234567' })
  id: string;

  @ApiProperty({ example: 'Maria da Silva' })
  nome: string;

  @ApiProperty({ example: '12345678900' })
  cpf: string;

  @ApiProperty({ example: '/uploads/patient_123.jpg', nullable: true })
  fotoUrl: string | null;

  static fromPatient(patient: Paciente): PatientResponse {
    const response = new PatientResponse();
    response.id = patient.id;
    response.nome = patient.nome;
    response.cpf = patient.cpf;
    response.fotoUrl = patient.fotoUrl ?? null;
    return response;
  }
}
