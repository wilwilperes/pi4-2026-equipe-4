import { describe, expect, it } from 'vitest';
import { FinanceService } from './finance.service.js';

describe('FinanceService (dados fixos)', () => {
  it('lista tudo sem filtros', () => {
    const r = new FinanceService().listServices({});
    expect(r.data?.total).toBe(4);
  });

  it('filtra por período e status', () => {
    const r = new FinanceService().listServices({
      inicio: '01/11/2026',
      fim: '30/11/2026',
      statusRepasse: 'PENDENTE',
    });
    expect(r.data?.total).toBe(2);
  });

  it('retorna mensagem quando não há resultados', () => {
    const r = new FinanceService().listServices({
      inicio: '01/01/2020',
      fim: '02/01/2020',
    });
    expect(r.data?.total).toBe(0);
    expect(r.data?.mensagem).toBe('Não há registros para os filtros aplicados');
  });

  it('quita repasse e rejeita segunda quitação', () => {
    const service = new FinanceService();
    const id = '507f1f77bcf86cd799439031';
    const r = service.payTransfer(id, { dataRepasse: '15/11/2026' });
    expect(r.data).toEqual({
      id,
      statusRepasse: 'PAGO',
      dataRepasse: '15/11/2026',
    });
    expect(() => service.payTransfer(id, {})).toThrow();
  });

  it('relatório soma corretamente', () => {
    const r = new FinanceService().financialReport({
      inicio: '01/11/2026',
      fim: '30/11/2026',
    });
    expect(r.data).toMatchObject({
      quantidadeServicos: 3,
      totalLiquido: 400,
      totalClinica: 178,
      totalProfissionais: 222,
      totalRepassesPagos: 72,
      totalRepassesPendentes: 150,
    });
  });

  it('rejeita período invertido e data inválida', () => {
    const s = new FinanceService();
    expect(() =>
      s.financialReport({ inicio: '30/11/2026', fim: '01/11/2026' }),
    ).toThrow();
    expect(() =>
      s.financialReport({ inicio: '31/02/2026', fim: '01/03/2026' }),
    ).toThrow();
  });
});
