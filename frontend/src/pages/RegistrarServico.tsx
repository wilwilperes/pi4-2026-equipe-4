import { useEffect, useState, type FormEvent } from 'react';
import Layout from '../components/Layout';
import { buscarProfissionais, registrarAgendamento, type Profissional } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function RegistrarServico() {
  const { token } = useAuth();

  const [medicos, setMedicos] = useState<Profissional[]>([]);
  const [carregandoMedicos, setCarregandoMedicos] = useState(true);
  const [erroMedicos, setErroMedicos] = useState<string | null>(null);

  const procedimentos = [
    {
      id: '670000000000000000000001',
      nome: 'Limpeza e Profilaxia',
      valorBase: 0,
    },
    {
      id: '670000000000000000000002',
      nome: 'Restauração em Resina',
      valorBase: 0,
    },
    {
      id: '670000000000000000000003',
      nome: 'Extração Simples',
      valorBase: 0,
    },
    {
      id: '670000000000000000000004',
      nome: 'Tratamento de Canal',
      valorBase: 0,
    },
    {
      id: '670000000000000000000005',
      nome: 'Clareamento Dental',
      valorBase: 0,
    },
    {
      id: '670000000000000000000006',
      nome: 'Implante Dentário',
      valorBase: 0,
    },
    {
      id: '670000000000000000000007',
      nome: 'Manutenção Ortodôntica',
      valorBase: 0,
    },
    {
      id: '670000000000000000000008',
      nome: 'Raspagem Periodontal',
      valorBase: 0,
    },
    {
      id: '670000000000000000000009',
      nome: 'Prótese Total Removível',
      valorBase: 0,
    },
  ];

  const [medicoId, setMedicoId] = useState('');
  const [procedimentoId, setProcedimentoId] = useState('');
  const [data, setData] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [pacienteNome, setPacienteNome] = useState('');
  const [pacienteTipo, setPacienteTipo] = useState<
    'PARTICULAR' | 'CONVENIO'
  >('PARTICULAR');

  const [formaPagamento, setFormaPagamento] = useState<
    | 'PIX'
    | 'DINHEIRO'
    | 'CARTAO_DEBITO'
    | 'CARTAO_CREDITO'
    | 'CONVENIO'
    | 'BOLETO'
  >('PIX');

  const [valorBruto, setValorBruto] = useState('');
  const [taxaDesconto, setTaxaDesconto] = useState('0');
  const [insumoClinica, setInsumoClinica] = useState(false);

  const [enviando, setEnviando] = useState(false);
  const [confirmado, setConfirmado] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  function formatarDataParaBackend(data: string): string {
    const [ano, mes, dia] = data.split('-');
    return `${dia}/${mes}/${ano}`;
  }

  useEffect(() => {
    async function carregarMedicos() {
      if (!token) {
        setErroMedicos('Usuário não autenticado.');
        setCarregandoMedicos(false);
        return;
      }

      try {
        setCarregandoMedicos(true);
        setErroMedicos(null);

        const profissionais = await buscarProfissionais(token);

        setMedicos(
          profissionais.filter((profissional) => profissional.ativo),
        );
      } catch (error) {
        setErroMedicos(
          error instanceof Error
            ? error.message
            : 'Não foi possível carregar os profissionais.',
        );
      } finally {
        setCarregandoMedicos(false);
      }
    }

    carregarMedicos();
  }, [token]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    setConfirmado(null);
    setErro(null);

    if (
      !medicoId ||
      !procedimentoId ||
      !data ||
      !pacienteNome ||
      !valorBruto
    ) {
      setErro('Preencha todos os campos obrigatórios.');
      return;
    }

    if (!token) {
      setErro('Usuário não autenticado.');
      return;
    }

    try {
      setEnviando(true);

      await registrarAgendamento(token, {
        profissionalId: medicoId,
        procedimentoId,
        dataAtendimento: formatarDataParaBackend(data),
        pacienteNome,
        pacienteTipo,
        formaPagamento,
        valorBruto: Number(valorBruto),
        taxaDesconto: Number(taxaDesconto) || 0,
        insumosClinica: insumoClinica,
      });

      setConfirmado(
        `Serviço de ${pacienteNome} registrado com sucesso.`,
      );

      setPacienteNome('');
      setValorBruto('');
      setTaxaDesconto('0');
      setInsumoClinica(false);
      setMedicoId('');
      setProcedimentoId('');
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível registrar o serviço.',
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Layout>
      <div className="page-head">
        <div>
          <h1 className="page-title">Registrar serviço</h1>
          <p className="page-desc">
            Registre um atendimento e envie os dados para o backend.
          </p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 640 }}>
        <form onSubmit={handleSubmit}>
          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="medico">Médico responsável</label>

              <select
                id="medico"
                required
                value={medicoId}
                onChange={(e) => setMedicoId(e.target.value)}
                disabled={carregandoMedicos}
              >
                <option value="">
                  {carregandoMedicos
                    ? 'Carregando...'
                    : 'Selecione...'}
                </option>

                {medicos.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome}
                    {m.especialidade ? ` — ${m.especialidade}` : ''}
                  </option>
                ))}
              </select>

              {erroMedicos && (
                <small style={{ color: 'var(--danger)' }}>
                  {erroMedicos}
                </small>
              )}
            </div>

            <div className="field">
              <label htmlFor="procedimento">Procedimento</label>

              <select
                id="procedimento"
                required
                value={procedimentoId}
                onChange={(e) => setProcedimentoId(e.target.value)}
              >
                <option value="">Selecione...</option>

                {procedimentos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="data">Data do atendimento</label>

              <input
                id="data"
                type="date"
                required
                value={data}
                onChange={(e) => setData(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="pagamento">Forma de pagamento</label>

              <select
                id="pagamento"
                value={formaPagamento}
                onChange={(e) =>
                  setFormaPagamento(
                    e.target.value as
                    | 'PIX'
                    | 'DINHEIRO'
                    | 'CARTAO_DEBITO'
                    | 'CARTAO_CREDITO'
                    | 'CONVENIO'
                    | 'BOLETO',
                  )
                }
              >
                <option value="PIX">PIX</option>
                <option value="DINHEIRO">Dinheiro</option>
                <option value="CARTAO_DEBITO">
                  Cartão de débito
                </option>
                <option value="CARTAO_CREDITO">
                  Cartão de crédito
                </option>
                <option value="CONVENIO">Convênio</option>
                <option value="BOLETO">Boleto</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="tipoPaciente">Tipo do paciente</label>

            <select
              id="tipoPaciente"
              value={pacienteTipo}
              onChange={(e) =>
                setPacienteTipo(
                  e.target.value as 'PARTICULAR' | 'CONVENIO',
                )
              }
            >
              <option value="PARTICULAR">Particular</option>
              <option value="CONVENIO">Convênio</option>
            </select>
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
              onChange={(e) =>
                setInsumoClinica(e.target.checked)
              }
            />

            <label htmlFor="insumo">
              Insumos utilizados foram fornecidos pela clínica
            </label>
          </div>

          {erro && (
            <div
              className="login-hint"
              style={{
                marginTop: 14,
                color: 'var(--danger)',
              }}
            >
              {erro}
            </div>
          )}

          {confirmado && (
            <div
              className="login-hint"
              style={{ marginTop: 14 }}
            >
              {confirmado}
            </div>
          )}

          <div
            className="modal-actions"
            style={{
              justifyContent: 'flex-start',
              marginTop: 18,
            }}
          >
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: 'auto' }}
              disabled={enviando || carregandoMedicos}
            >
              {enviando ? 'Registrando...' : 'Registrar serviço'}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
