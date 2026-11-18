import { useEffect, useState, type FormEvent } from 'react';
import { AlertaErro } from '../components/EstadosTela';
import Layout from '../components/Layout';
import { api, ApiError } from '../services/api';
import { listarPacientes, mascararCpf } from '../services/pacientes';
import { listarProcedimentos } from '../services/procedimentos';
import type {
  Atendimento,
  CreateAtendimento,
  FormaPagamento,
  Paciente,
  Procedimento,
  Profissional,
  TipoPaciente,
} from '../types';

function formatMoney(n: number): string {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function toDataBr(iso: string): string {
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

function hojeIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const FORMAS_PAGAMENTO: { valor: FormaPagamento; label: string }[] = [
  { valor: 'PIX', label: 'PIX' },
  { valor: 'DINHEIRO', label: 'Dinheiro' },
  { valor: 'CARTAO_DEBITO', label: 'Cartão de débito' },
  { valor: 'CARTAO_CREDITO', label: 'Cartão de crédito' },
  { valor: 'CONVENIO', label: 'Convênio' },
  { valor: 'BOLETO', label: 'Boleto' },
];

export default function RegistrarServico() {
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [carregandoListas, setCarregandoListas] = useState(true);
  const [erroListas, setErroListas] = useState<string | null>(null);
  const [falhas, setFalhas] = useState({ profissionais: false, procedimentos: false, pacientes: false });
  const [tentativaListas, setTentativaListas] = useState(0);
  const [pacientesLocais, setPacientesLocais] = useState(false);

  const [profissionalId, setProfissionalId] = useState('');
  const [procedimentoId, setProcedimentoId] = useState('');
  const [data, setData] = useState(hojeIso);
  const [pacienteId, setPacienteId] = useState('');
  const [pacienteTipo, setPacienteTipo] = useState<TipoPaciente>('PARTICULAR');
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>('PIX');
  const [valorBruto, setValorBruto] = useState('');
  const [taxaDesconto, setTaxaDesconto] = useState('0');
  const [insumosClinica, setInsumosClinica] = useState(false);

  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [registrado, setRegistrado] = useState<Atendimento | null>(null);

  useEffect(() => {
    let ativo = true;

    async function carregarListas() {
      setCarregandoListas(true);
      setErroListas(null);

      const [profs, procs, pacs] = await Promise.allSettled([
        api.get<Profissional[]>('/professionals/getall-professionals'),
        listarProcedimentos(),
        listarPacientes(),
      ]);

      if (!ativo) return;

      if (profs.status === 'fulfilled') setProfissionais(profs.value.filter((p) => p.ativo));
      if (procs.status === 'fulfilled') setProcedimentos(procs.value.filter((p) => p.ativo));
      if (pacs.status === 'fulfilled') {
        setPacientes(pacs.value.pacientes);
        setPacientesLocais(pacs.value.local);
      }

      setFalhas({
        profissionais: profs.status === 'rejected',
        procedimentos: procs.status === 'rejected',
        pacientes: pacs.status === 'rejected',
      });

      const falha = [profs, procs, pacs].find((r) => r.status === 'rejected');
      if (falha) {
        setErroListas(
          falha.reason instanceof ApiError
            ? falha.reason.message
            : 'Não foi possível carregar os dados do formulário.',
        );
      }

      setCarregandoListas(false);
    }

    void carregarListas();

    return () => {
      ativo = false;
    };
  }, [tentativaListas]);

  function opcaoInicial(falhou: boolean, vazia: boolean, rotuloVazia: string): string {
    if (carregandoListas) return 'Carregando…';
    if (falhou) return 'Indisponível no momento';
    if (vazia) return rotuloVazia;
    return 'Selecione…';
  }

  const semProfissionais = !carregandoListas && !falhas.profissionais && profissionais.length === 0;
  const semProcedimentos = !carregandoListas && !falhas.procedimentos && procedimentos.length === 0;
  const semPacientes = !carregandoListas && !falhas.pacientes && pacientes.length === 0;

  function handleProcedimento(id: string) {
    setProcedimentoId(id);
    const proc = procedimentos.find((p) => p.id === id);
    if (proc && !valorBruto) setValorBruto(String(proc.valorBase));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setRegistrado(null);

    if (!profissionalId || !procedimentoId || !pacienteId) {
      setErro('Selecione o cirurgião-dentista, o procedimento e o paciente.');
      return;
    }

    const payload: CreateAtendimento = {
      dataAtendimento: toDataBr(data),
      pacienteTipo,
      formaPagamento,
      valorBruto: Math.round(Number(valorBruto) * 100) / 100,
      taxaDesconto: Number(taxaDesconto) || 0,
      insumosClinica,
    };

    setEnviando(true);
    try {
      const atendimento = await api.post<Atendimento>(
        `/appointments/register-appointment/${profissionalId}/${procedimentoId}/${pacienteId}`,
        payload,
      );
      setRegistrado(atendimento);
      setPacienteId('');
      setValorBruto('');
      setTaxaDesconto('0');
      setInsumosClinica(false);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível registrar o serviço.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Layout title="Registrar serviço" subtitle="Registro de atendimento com cálculo automático do repasse">
      <div className="card" style={{ maxWidth: 680 }}>
        {erroListas && (
          <AlertaErro mensagem={erroListas} onTentarNovamente={() => setTentativaListas((n) => n + 1)} />
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="profissional">Cirurgião-dentista responsável</label>
              <select
                id="profissional"
                required
                disabled={carregandoListas || falhas.profissionais || semProfissionais}
                value={profissionalId}
                onChange={(e) => setProfissionalId(e.target.value)}
              >
                <option value="">
                  {opcaoInicial(falhas.profissionais, semProfissionais, 'Nenhum dentista ativo')}
                </option>
                {profissionais.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome} — {p.especialidade}
                  </option>
                ))}
              </select>
              {semProfissionais && (
                <small className="field-hint">Cadastre ou ative um dentista para registrar serviços.</small>
              )}
            </div>
            <div className="field">
              <label htmlFor="procedimento">Procedimento</label>
              <select
                id="procedimento"
                required
                disabled={carregandoListas || falhas.procedimentos || semProcedimentos}
                value={procedimentoId}
                onChange={(e) => handleProcedimento(e.target.value)}
              >
                <option value="">
                  {opcaoInicial(falhas.procedimentos, semProcedimentos, 'Nenhum procedimento ativo')}
                </option>
                {procedimentos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome} ({formatMoney(p.valorBase)})
                  </option>
                ))}
              </select>
              {semProcedimentos && (
                <small className="field-hint">Cadastre ou ative um procedimento para registrar serviços.</small>
              )}
            </div>
          </div>

          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="data">Data do atendimento</label>
              <input id="data" type="date" required value={data} onChange={(e) => setData(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="pagamento">Forma de pagamento</label>
              <select
                id="pagamento"
                value={formaPagamento}
                onChange={(e) => setFormaPagamento(e.target.value as FormaPagamento)}
              >
                {FORMAS_PAGAMENTO.map((f) => (
                  <option key={f.valor} value={f.valor}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="paciente">Paciente</label>
              <select
                id="paciente"
                required
                disabled={carregandoListas || falhas.pacientes || semPacientes}
                value={pacienteId}
                onChange={(e) => setPacienteId(e.target.value)}
              >
                <option value="">
                  {opcaoInicial(falhas.pacientes, semPacientes, 'Nenhum paciente cadastrado')}
                </option>
                {pacientes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome} — CPF {mascararCpf(p.cpf)}
                  </option>
                ))}
              </select>
              {semPacientes && (
                <small className="field-hint">Cadastre um paciente para registrar serviços.</small>
              )}
              {pacientesLocais && (
                <small className="field-hint">
                  Lista provisória (seed): o backend ainda não tem rota de listagem de pacientes.
                </small>
              )}
            </div>
            <div className="field">
              <label htmlFor="tipo-paciente">Tipo de paciente</label>
              <select
                id="tipo-paciente"
                value={pacienteTipo}
                onChange={(e) => setPacienteTipo(e.target.value as TipoPaciente)}
              >
                <option value="PARTICULAR">Particular</option>
                <option value="CONVENIO">Convênio</option>
              </select>
            </div>
          </div>

          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="valor">Valor bruto (R$)</label>
              <input
                id="valor"
                type="number"
                min={0.01}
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
              checked={insumosClinica}
              onChange={(e) => setInsumosClinica(e.target.checked)}
            />
            <label htmlFor="insumo">Insumos utilizados foram fornecidos pela clínica</label>
          </div>

          {erro && (
            <div className="login-error" role="alert" style={{ marginTop: 6 }}>
              {erro}
            </div>
          )}

          <div className="calc-box" aria-live="polite">
            {!registrado && 'O repasse é calculado pelo sistema, conforme o contrato do profissional, ao registrar o serviço.'}
            {registrado && (
              <>
                <div className="calc-row">
                  <span>
                    <b>Serviço registrado</b> — {registrado.pacienteNome} (CPF {registrado.pacienteCpf}),{' '}
                    {registrado.procedure.nome} com{' '}
                    {registrado.professional.nome} em {registrado.dataAtendimento}
                  </span>
                </div>
                <div className="calc-row">
                  <span>Percentual aplicado ({registrado.insumosClinica ? 'insumo da clínica' : 'padrão'})</span>
                  <b>{registrado.percentualAplicado}%</b>
                </div>
                <div className="calc-row">
                  <span>Valor líquido (após desconto)</span>
                  <b>{formatMoney(registrado.valorLiquido)}</b>
                </div>
                <div className="calc-row total">
                  <span>Valor do profissional</span>
                  <b style={{ color: 'var(--blue-2)' }}>{formatMoney(registrado.valorProfissional)}</b>
                </div>
                <div className="calc-row">
                  <span>Valor da clínica</span>
                  <b style={{ color: 'var(--success)' }}>{formatMoney(registrado.valorClinica)}</b>
                </div>
              </>
            )}
          </div>

          <div className="modal-actions" style={{ justifyContent: 'flex-start', marginTop: 18 }}>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: 'auto' }}
              disabled={enviando || carregandoListas}
            >
              {enviando ? 'Registrando…' : 'Registrar serviço'}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
