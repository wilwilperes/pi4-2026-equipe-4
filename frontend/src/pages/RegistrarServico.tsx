import { useMemo, useState, type FormEvent } from 'react';
import Layout from '../components/Layout';
import { MOCK_USUARIOS, MOCK_PROCEDIMENTOS, MOCK_REGRAS_REPASSE } from '../data/mockData';

function formatMoney(n: number): string {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

interface Calculo {
  ok: boolean;
  error?: string;
  percentual?: number;
  valorLiquido?: number;
  valorMedico?: number;
  valorClinica?: number;
}

function calcularRepasse(
  medicoId: string,
  procedimentoId: string,
  valorBruto: number,
  descontoPct: number,
  insumoClinica: boolean,
): Calculo {
  const regra = MOCK_REGRAS_REPASSE.find(
    (r) => r.medicoId === medicoId && r.procedimentoId === procedimentoId,
  );
  if (!regra) {
    return {
      ok: false,
      error:
        'Não há regra de repasse configurada para este médico e procedimento. Configure a regra antes de registrar o serviço.',
    };
  }
  const percentual = insumoClinica ? regra.percentualInsumo : regra.percentualPadrao;
  const valorLiquido = valorBruto * (1 - descontoPct / 100);
  const valorMedico = valorLiquido * (percentual / 100);
  const valorClinica = valorLiquido - valorMedico;
  return { ok: true, percentual, valorLiquido, valorMedico, valorClinica };
}

export default function RegistrarServico() {
  const medicos = useMemo(() => MOCK_USUARIOS.filter((u) => u.funcao === 'MEDICO' && u.ativo), []);
  const procedimentos = useMemo(() => MOCK_PROCEDIMENTOS.filter((p) => p.ativo), []);

  const [medicoId, setMedicoId] = useState('');
  const [procedimentoId, setProcedimentoId] = useState('');
  const [data, setData] = useState(() => new Date().toISOString().slice(0, 10));
  const [pacienteNome, setPacienteNome] = useState('');
  const [formaPagamento, setFormaPagamento] = useState('PIX');
  const [valorBruto, setValorBruto] = useState('');
  const [taxaDesconto, setTaxaDesconto] = useState('0');
  const [insumoClinica, setInsumoClinica] = useState(false);
  const [confirmado, setConfirmado] = useState<string | null>(null);

  const calculo: Calculo | null =
    medicoId && procedimentoId && valorBruto
      ? calcularRepasse(medicoId, procedimentoId, Number(valorBruto), Number(taxaDesconto) || 0, insumoClinica)
      : null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setConfirmado(null);
    if (!medicoId || !procedimentoId || !data || !pacienteNome || !valorBruto) return;
    if (!calculo || !calculo.ok) return;

    // Sprint 1: apenas navegação com dados mockados — nenhuma chamada de API ainda.
    setConfirmado(
      `Serviço de ${pacienteNome} registrado (mock): repasse de ${formatMoney(calculo.valorMedico!)} para o médico.`,
    );
    setPacienteNome('');
    setValorBruto('');
    setTaxaDesconto('0');
    setInsumoClinica(false);
  }

  return (
    <Layout>
      <div className="page-head">
        <div>
          <h1 className="page-title">Registrar serviço</h1>
          <p className="page-desc">Tela navegável da Sprint 1 — cálculo com dados mockados, sem persistência</p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 640 }}>
        <form onSubmit={handleSubmit}>
          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="medico">Médico responsável</label>
              <select id="medico" required value={medicoId} onChange={(e) => setMedicoId(e.target.value)}>
                <option value="">Selecione…</option>
                {medicos.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="procedimento">Procedimento</label>
              <select
                id="procedimento"
                required
                value={procedimentoId}
                onChange={(e) => setProcedimentoId(e.target.value)}
              >
                <option value="">Selecione…</option>
                {procedimentos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome} ({formatMoney(p.valorBase)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="data">Data do atendimento</label>
              <input id="data" type="date" required value={data} onChange={(e) => setData(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="pagamento">Forma de pagamento</label>
              <select id="pagamento" value={formaPagamento} onChange={(e) => setFormaPagamento(e.target.value)}>
                <option>PIX</option>
                <option>Dinheiro</option>
                <option>Cartão de débito</option>
                <option>Cartão de crédito</option>
                <option>Convênio</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="paciente">Nome do paciente</label>
            <input
              id="paciente"
              type="text"
              required
              value={pacienteNome}
              onChange={(e) => setPacienteNome(e.target.value)}
            />
          </div>

          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="valor">Valor bruto (R$)</label>
              <input
                id="valor"
                type="number"
                min={0}
                step="0.01"
                required
                value={valorBruto}
                onChange={(e) => setValorBruto(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="desconto">Desconto (%)</label>
              <input
                id="desconto"
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={taxaDesconto}
                onChange={(e) => setTaxaDesconto(e.target.value)}
              />
            </div>
          </div>

          <div className="checkbox-row">
            <input
              id="insumo"
              type="checkbox"
              checked={insumoClinica}
              onChange={(e) => setInsumoClinica(e.target.checked)}
            />
            <label htmlFor="insumo">Insumos utilizados foram fornecidos pela clínica</label>
          </div>

          <div className="calc-box">
            {!calculo && 'Selecione médico, procedimento e valor para ver o cálculo do repasse.'}
            {calculo && !calculo.ok && <span style={{ color: 'var(--danger)', fontWeight: 600 }}>{calculo.error}</span>}
            {calculo && calculo.ok && (
              <>
                <div className="calc-row">
                  <span>Percentual aplicado ({insumoClinica ? 'insumo da clínica' : 'padrão'})</span>
                  <b>{calculo.percentual}%</b>
                </div>
                <div className="calc-row">
                  <span>Valor líquido (após desconto)</span>
                  <b>{formatMoney(calculo.valorLiquido!)}</b>
                </div>
                <div className="calc-row total">
                  <span>Valor do médico</span>
                  <b style={{ color: 'var(--blue-2)' }}>{formatMoney(calculo.valorMedico!)}</b>
                </div>
                <div className="calc-row">
                  <span>Valor da clínica</span>
                  <b style={{ color: 'var(--success)' }}>{formatMoney(calculo.valorClinica!)}</b>
                </div>
              </>
            )}
          </div>

          {confirmado && <div className="login-hint" style={{ marginTop: 14 }}>{confirmado}</div>}

          <div className="modal-actions" style={{ justifyContent: 'flex-start', marginTop: 18 }}>
            <button type="submit" className="btn btn-primary" style={{ width: 'auto' }}>
              Registrar serviço
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
