import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { IProcedureRepository } from '../../procedures/interfaces/procedure.repository.interface.js';
import type { IProfessionalRepository } from '../interfaces/professional.repository.interface.js';
import { ProfessionalService } from './professional.service.js';

describe('ProfessionalService', () => {
  let service: ProfessionalService;
  let professionalRepository: IProfessionalRepository;
  let procedureRepository: IProcedureRepository;

  const mockProfessional = {
    id: '660000000000000000000001',
    nome: 'Dra. Juliana',
    email: 'juliana@clinica.com',
    cro: 'CRO-CE 10201',
    especialidade: ['Ortodontia'],
    ativo: true,
    anonimizado: false,
    criadoEm: new Date('2026-09-01T09:00:00Z'),
    dadosBancarios: null,
    contratos: [],
  };

  const mockProcedure = {
    id: '670000000000000000000001',
    nome: 'Limpeza e Profilaxia',
    descricao: 'Remoção de tártaro',
    valorBase: 150,
    ativo: true,
  };

  beforeEach(() => {
    professionalRepository = {
      findById: vi.fn(),
      findByEmail: vi.fn(),
      findByCro: vi.fn(),
      findAll: vi.fn(),
      findAllByActive: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateActive: vi.fn(),
      updateRepassRules: vi.fn(),
    } as unknown as IProfessionalRepository;

    procedureRepository = {
      findById: vi.fn(),
      findAll: vi.fn(),
      findAllByActive: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      deactivate: vi.fn(),
    } as unknown as IProcedureRepository;

    service = new ProfessionalService(professionalRepository, procedureRepository);
  });

  describe('create', () => {
    it('deve cadastrar um profissional com sucesso', async () => {
      vi.mocked(professionalRepository.findByEmail).mockResolvedValue(null);
      vi.mocked(professionalRepository.findByCro).mockResolvedValue(null);
      vi.mocked(professionalRepository.create).mockResolvedValue(mockProfessional);

      const response = await service.create({
        nome: 'Dra. Juliana',
        email: 'juliana@clinica.com',
        cro: 'CRO-CE 10201',
        especialidade: ['Ortodontia'],
      });

      expect(response.success).toBe(true);
      expect(response.data?.nome).toBe('Dra. Juliana');
    });

    it('deve rejeitar e-mail duplicado com EMAIL_JA_CADASTRADO', async () => {
      vi.mocked(professionalRepository.findByEmail).mockResolvedValue(mockProfessional);

      await expect(
        service.create({
          nome: 'Outro Médico',
          email: 'juliana@clinica.com',
          cro: 'CRO-CE 99999',
          especialidade: ['Endodontia'],
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('deve rejeitar CRO duplicado com CRO_JA_CADASTRADO', async () => {
      vi.mocked(professionalRepository.findByEmail).mockResolvedValue(null);
      vi.mocked(professionalRepository.findByCro).mockResolvedValue(mockProfessional);

      await expect(
        service.create({
          nome: 'Outro Médico',
          email: 'outro@clinica.com',
          cro: 'CRO-CE 10201',
          especialidade: ['Endodontia'],
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('deve rejeitar especialidade vazia', async () => {
      vi.mocked(professionalRepository.findByEmail).mockResolvedValue(null);
      vi.mocked(professionalRepository.findByCro).mockResolvedValue(null);

      await expect(
        service.create({
          nome: 'Dra. Juliana',
          email: 'juliana@clinica.com',
          cro: 'CRO-CE 10201',
          especialidade: ['   '],
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getAllActive e getAllInactive', () => {
    it('deve retornar apenas profissionais ativos', async () => {
      vi.mocked(professionalRepository.findAllByActive).mockResolvedValue([mockProfessional]);

      const response = await service.getAllActive();

      expect(response.success).toBe(true);
      expect(response.data).toHaveLength(1);
      expect(professionalRepository.findAllByActive).toHaveBeenCalledWith(true);
    });

    it('deve retornar apenas profissionais inativos', async () => {
      vi.mocked(professionalRepository.findAllByActive).mockResolvedValue([
        { ...mockProfessional, ativo: false },
      ]);

      const response = await service.getAllInactive();

      expect(response.success).toBe(true);
      expect(response.data).toHaveLength(1);
      expect(professionalRepository.findAllByActive).toHaveBeenCalledWith(false);
    });
  });

  describe('getById', () => {
    it('deve retornar profissional quando encontrado', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue(mockProfessional);

      const response = await service.getById('660000000000000000000001');

      expect(response.success).toBe(true);
      expect(response.data?.id).toBe(mockProfessional.id);
    });

    it('deve lançar NotFoundException quando profissional não existir', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue(null);

      await expect(service.getById('inexistente')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('deve atualizar dados do profissional com sucesso', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue(mockProfessional);
      vi.mocked(professionalRepository.update).mockResolvedValue({
        ...mockProfessional,
        nome: 'Dra. Juliana Mendes',
      });

      const response = await service.update(mockProfessional.id, {
        nome: 'Dra. Juliana Mendes',
      });

      expect(response.success).toBe(true);
      expect(response.data?.nome).toBe('Dra. Juliana Mendes');
      expect(professionalRepository.update).toHaveBeenCalledWith(
        mockProfessional.id,
        expect.objectContaining({ nome: 'Dra. Juliana Mendes' }),
      );
    });

    it('deve lançar NotFoundException ao tentar atualizar profissional inexistente', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue(null);

      await expect(
        service.update('inexistente', { nome: 'Novo Nome' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('deve rejeitar atualização com e-mail já pertencente a outro profissional', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue(mockProfessional);
      vi.mocked(professionalRepository.findByEmail).mockResolvedValue({
        ...mockProfessional,
        id: '660000000000000000000002',
        email: 'marcelo@clinica.com',
      });

      await expect(
        service.update(mockProfessional.id, { email: 'marcelo@clinica.com' }),
      ).rejects.toThrow(ConflictException);
    });

    it('deve permitir manter o mesmo e-mail na atualização', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue(mockProfessional);
      vi.mocked(professionalRepository.update).mockResolvedValue(mockProfessional);

      const response = await service.update(mockProfessional.id, {
        email: mockProfessional.email,
      });

      expect(response.success).toBe(true);
      expect(professionalRepository.findByEmail).not.toHaveBeenCalled();
    });

    it('deve rejeitar atualização com CRO já pertencente a outro profissional', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue(mockProfessional);
      vi.mocked(professionalRepository.findByCro).mockResolvedValue({
        ...mockProfessional,
        id: '660000000000000000000002',
        cro: 'CRO-CE 10202',
      });

      await expect(
        service.update(mockProfessional.id, { cro: 'CRO-CE 10202' }),
      ).rejects.toThrow(ConflictException);
    });

    it('deve permitir manter o mesmo CRO na atualização', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue(mockProfessional);
      vi.mocked(professionalRepository.update).mockResolvedValue(mockProfessional);

      const response = await service.update(mockProfessional.id, {
        cro: mockProfessional.cro,
      });

      expect(response.success).toBe(true);
      expect(professionalRepository.findByCro).not.toHaveBeenCalled();
    });

    it('deve rejeitar nome vazio na atualização', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue(mockProfessional);

      await expect(
        service.update(mockProfessional.id, { nome: '   ' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('deactivate e activate', () => {
    it('deve desativar profissional ativo com sucesso', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue(mockProfessional);
      vi.mocked(professionalRepository.updateActive).mockResolvedValue({
        ...mockProfessional,
        ativo: false,
      });

      const response = await service.deactivate(mockProfessional.id);

      expect(response.success).toBe(true);
      expect(response.data?.ativo).toBe(false);
      expect(professionalRepository.updateActive).toHaveBeenCalledWith(
        mockProfessional.id,
        false,
      );
    });

    it('deve lançar UnprocessableEntityException se o profissional já estiver inativo', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue({
        ...mockProfessional,
        ativo: false,
      });

      await expect(service.deactivate(mockProfessional.id)).rejects.toThrow(
        UnprocessableEntityException,
      );
    });

    it('deve reativar profissional inativo com sucesso', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue({
        ...mockProfessional,
        ativo: false,
      });
      vi.mocked(professionalRepository.updateActive).mockResolvedValue({
        ...mockProfessional,
        ativo: true,
      });

      const response = await service.activate(mockProfessional.id);

      expect(response.success).toBe(true);
      expect(response.data?.ativo).toBe(true);
      expect(professionalRepository.updateActive).toHaveBeenCalledWith(
        mockProfessional.id,
        true,
      );
    });

    it('deve lançar UnprocessableEntityException se o profissional já estiver ativo ao tentar reativar', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue(mockProfessional);

      await expect(service.activate(mockProfessional.id)).rejects.toThrow(
        UnprocessableEntityException,
      );
    });
  });

  describe('regras de repasse (RF005)', () => {
    it('deve criar uma nova regra de repasse quando não existir', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue(mockProfessional);
      vi.mocked(procedureRepository.findById).mockResolvedValue(mockProcedure);
      vi.mocked(professionalRepository.updateRepassRules).mockResolvedValue(mockProfessional);

      const response = await service.setRepassRule(
        mockProfessional.id,
        mockProcedure.id,
        { percentualPadrao: 60, percentualComInsumoClinica: 50 },
      );

      expect(response.success).toBe(true);
      expect(response.data?.percentualPadrao).toBe(60);
      expect(response.data?.porcentagemPadrao).toBe(60);
      expect(professionalRepository.updateRepassRules).toHaveBeenCalledWith(
        mockProfessional.id,
        [
          {
            procedimentoId: mockProcedure.id,
            porcentagemPadrao: 60,
            porcentagemComInsumoClinica: 50,
          },
        ],
      );
    });

    it('deve atualizar a regra existente do mesmo procedimento sem duplicar', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue({
        ...mockProfessional,
        contratos: [
          {
            procedimentoId: mockProcedure.id,
            porcentagemPadrao: 40,
            porcentagemComInsumoClinica: 30,
          },
        ],
      });
      vi.mocked(procedureRepository.findById).mockResolvedValue(mockProcedure);
      vi.mocked(professionalRepository.updateRepassRules).mockResolvedValue(mockProfessional);

      await service.setRepassRule(mockProfessional.id, mockProcedure.id, {
        percentualPadrao: 65,
        percentualComInsumoClinica: 55,
      });

      expect(professionalRepository.updateRepassRules).toHaveBeenCalledWith(
        mockProfessional.id,
        [
          {
            procedimentoId: mockProcedure.id,
            porcentagemPadrao: 65,
            porcentagemComInsumoClinica: 55,
          },
        ],
      );
    });

    it('deve rejeitar configuração se profissional ou procedimento estiver inativo', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue({
        ...mockProfessional,
        ativo: false,
      });
      vi.mocked(procedureRepository.findById).mockResolvedValue(mockProcedure);

      await expect(
        service.setRepassRule(mockProfessional.id, mockProcedure.id, {
          percentualPadrao: 60,
          percentualComInsumoClinica: 50,
        }),
      ).rejects.toThrow(UnprocessableEntityException);
    });

    it('deve listar as regras de repasse enriquecidas com dados do procedimento', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue({
        ...mockProfessional,
        contratos: [
          {
            procedimentoId: mockProcedure.id,
            porcentagemPadrao: 60,
            porcentagemComInsumoClinica: 50,
          },
        ],
      });
      vi.mocked(procedureRepository.findAll).mockResolvedValue([mockProcedure]);

      const response = await service.getRepassRules(mockProfessional.id);

      expect(response.success).toBe(true);
      expect(response.data).toHaveLength(1);
      expect(response.data?.[0].procedimentoNome).toBe(mockProcedure.nome);
    });

    it('deve remover uma regra de repasse existente', async () => {
      vi.mocked(professionalRepository.findById).mockResolvedValue({
        ...mockProfessional,
        contratos: [
          {
            procedimentoId: mockProcedure.id,
            porcentagemPadrao: 60,
            porcentagemComInsumoClinica: 50,
          },
        ],
      });
      vi.mocked(professionalRepository.updateRepassRules).mockResolvedValue(mockProfessional);

      const response = await service.removeRepassRule(
        mockProfessional.id,
        mockProcedure.id,
      );

      expect(response.data?.removido).toBe(true);
      expect(professionalRepository.updateRepassRules).toHaveBeenCalledWith(
        mockProfessional.id,
        [],
      );
    });
  });
});
