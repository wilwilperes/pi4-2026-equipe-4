import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertaErro } from '../components/EstadosTela';
import { AlertIcon } from '../components/icons';
import Layout from '../components/Layout';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../services/api';
import { listarDentistasAtivos } from '../services/dentistas';
import { cadastrarPaciente, formatarCpf, listarPacientes, somenteDigitos } from '../services/pacientes';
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

function toDataBr(iso: string): string {
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

function hojeIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function numero(valor: string): number {
  return Number(valor.trim().replace(',', '.'));
}

function percentualValido(valor: string): boolean {
  if (!valor.trim()) return true;
  const n = numero(valor);
  return Number.isFinite(n) && n >= 0 && n <= 100;
}

const NOVO_PACIENTE = '__novo__';

const FORMAS_PAGAMENTO: { valor: FormaPagamento; label: string }[] = [
  { valor: 'PIX', label: 'PIX' },
  { valor: 'DINHEIRO', label: 'Dinheiro' },
  { valor: 'CARTAO_DEBITO', label: 'Cartão de débito' },
  { valor: 'CARTAO_CREDITO', label: 'Cartão de crédito' },
  { valor: 'CONVENIO', label: 'Convênio' },
  { valor: 'BOLETO', label: 'Boleto' },
];

export default function RegistrarServico() {
  const navigate = useNavigate();
  const toast = useToast();

  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [carregandoListas, setCarregandoListas] = useState(true);
  const [erroListas, setErroListas] = useState<string | null>(null);
  const [falhas, setFalhas] = useState({ profissionais: false, procedimentos: false, pacientes: false });
  const [tentativaListas, setTentativaListas] = useState(0);

  const [profissionalId, setProfissionalId] = useState('');
  const [pacienteId, setPacienteId] = useState('');
  const [nomeNovoPaciente, setNomeNovoPaciente] = useState('');
  const [cpfNovoPaciente, setCpfNovoPaciente] = useState('');
  const [pacienteTipo, setPacienteTipo] = useState<TipoPaciente | ''>('');
  const [procedimentoId, setProcedimentoId] = useState('');
  const [valorBruto, setValorBruto] = useState('');
  const [desconto, setDesconto] = useState('');
  const [taxa, setTaxa] = useState('');
  const [data, setData] = useState(hojeIso);
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento | ''>('');
  const [insumosClinica, setInsumosClinica] = useState(false);

  const [tentouEnviar, setTentouEnviar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;

    async function carregarListas() {
      setCarregandoListas(true);
      setErroListas(null);

      const [profs, procs, pacs] = await Promise.allSettled([
        listarDentistasAtivos(),
        listarProcedimentos(),
        listarPacientes(),
      ]);

      if (!ativo) return;

      if (profs.status === 'fulfilled') setProfissionais(profs.value);
      if (procs.status === 'fulfilled') setProcedimentos(procs.value.filter((p) => p.ativo));
      if (pacs.status === 'fulfilled') setPacientes(pacs.value);

      setFalhas({
        profissionais: profs.status === 'rejected',
        procedimentos: procs.status === 'rejected',
        pacientes: pacs.status === 'rejected',
      });

      const falha = [profs, procs, pacs].find((r) => r.status === 'rejected');
      if (falha) {
        setErroListas(
          falha.reason instanceof ApiError ? falha.reason.message : 'Não foi possível carregar os dados do formulário.',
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
    return 'Selecione...';
  }

  const semProfissionais = !carregandoListas && !falhas.profissionais && profissionais.length === 0;
  const semProcedimentos = !carregandoListas && !falhas.procedimentos && procedimentos.length === 0;
  const semPacientes = !carregandoListas && !falhas.pacientes && pacientes.length === 0;

  const paciente = pacientes.find((p) => p.id === pacienteId);
  const cadastrandoPaciente = pacienteId === NOVO_PACIENTE;
  const cpfNovoValido = somenteDigitos(cpfNovoPaciente).length === 11;
  const valorBrutoNumero = numero(valorBruto);
  const valorBrutoValido = Number.isFinite(valorBrutoNumero) && valorBrutoNumero > 0;
  const descontoTotal = (numero(desconto) || 0) + (numero(taxa) || 0);

  function selecionarProcedimento(id: string) {
    setProcedimentoId(id);
    const proc = procedimentos.find((p) => p.id === id);
    if (proc && !valorBruto) setValorBruto(String(proc.valorBase).replace('.', ','));
  }

  function invalido(vazio: boolean): boolean {
    return tentouEnviar && vazio;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTentouEnviar(true);
    setErro(null);

    const pacienteIncompleto = cadastrandoPaciente ? !nomeNovoPaciente.trim() || !cpfNovoPaciente : !pacienteId;
    if (!profissionalId || pacienteIncompleto || !pacienteTipo || !procedimentoId || !data || !formaPagamento) {
      setErro('O preenchimento de todos os campos é obrigatório!');
      return;
    }
    if (cadastrandoPaciente && !cpfNovoValido) {
      setErro('Informe um CPF com 11 dígitos.');
      return;
    }
    if (!valorBrutoValido) {
      setErro('Informe um valor bruto maior que zero.');
      return;
    }
    if (!percentualValido(desconto) || !percentualValido(taxa)) {
      setErro('Desconto e taxa devem estar entre 0% e 100%.');
      return;
    }
    if (descontoTotal > 100) {
      setErro('A soma de desconto e taxa não pode passar de 100%.');
      return;
    }

    const payload: CreateAtendimento = {
      dataAtendimento: toDataBr(data),
      pacienteTipo,
      formaPagamento,
      valorBruto: Math.round(valorBrutoNumero * 100) / 100,
      taxaDesconto: Math.round(descontoTotal * 100) / 100,
      insumosClinica,
    };

    setEnviando(true);

    let idPaciente = pacienteId;
    if (cadastrandoPaciente) {
      try {
        const novo = await cadastrarPaciente({ nome: nomeNovoPaciente.trim(), cpf: formatarCpf(cpfNovoPaciente) });
        idPaciente = novo.id;
        setPacientes((atual) => [...atual, novo].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')));
        setPacienteId(novo.id);
        setNomeNovoPaciente('');
        setCpfNovoPaciente('');
      } catch (e) {
        setErro(e instanceof ApiError ? e.message : 'Não foi possível cadastrar o paciente.');
        setEnviando(false);
        return;
      }
    }

    try {
      const atendimento = await api.post<Atendimento>(
        `/appointments/register-appointment/${profissionalId}/${procedimentoId}/${idPaciente}`,
        payload,
      );
      toast.sucesso('Serviço registrado com sucesso.');
      navigate(`/registrar-servico/${atendimento.id}`, { state: { servico: atendimento } });
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível registrar o serviço.');
      setEnviando(false);
    }
  }

  return (
    <Layout title="Registrar serviço" subtitle="Lance um atendimento realizado e calcule o repasse automaticamente">
      {erroListas && <AlertaErro mensagem={erroListas} onTentarNovamente={() => setTentativaListas((n) => n + 1)} />}

      <form className="reg-card" onSubmit={handleSubmit} noValidate aria-labelledby="reg-titulo">
        <h2 id="reg-titulo" className="reg-titulo">
          Registrar serviço
        </h2>

        {erro && (
          <p className="reg-alerta" role="alert">
            <AlertIcon />
            {erro}
          </p>
        )}

        <fieldset className="reg-secao" disabled={enviando}>
          <legend>Responsável</legend>
          <div className="reg-grid">
            <label className="reg-campo reg-largo" htmlFor="reg-profissional">
              <span>Dentista responsável</span>
              <select
                id="reg-profissional"
                value={profissionalId}
                disabled={carregandoListas || falhas.profissionais || semProfissionais}
                aria-invalid={invalido(!profissionalId)}
                onChange={(e) => setProfissionalId(e.target.value)}
              >
                <option value="">{opcaoInicial(falhas.profissionais, semProfissionais, 'Nenhum dentista ativo')}</option>
                {profissionais.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                    {p.especialidade.length > 0 ? ` — ${p.especialidade.join(', ')}` : ''}
                  </option>
                ))}
              </select>
              {semProfissionais && <small>Cadastre ou ative um dentista para registrar serviços.</small>}
            </label>
          </div>
        </fieldset>

        <fieldset className="reg-secao" disabled={enviando}>
          <legend>Paciente</legend>
          <div className="reg-grid">
            {cadastrandoPaciente ? (
              <div className="reg-campo">
                <label htmlFor="reg-paciente-nome">Paciente</label>
                <input
                  id="reg-paciente-nome"
                  value={nomeNovoPaciente}
                  placeholder="Nome do novo paciente"
                  autoComplete="off"
                  autoFocus
                  aria-invalid={invalido(!nomeNovoPaciente.trim())}
                  onChange={(e) => setNomeNovoPaciente(e.target.value)}
                />
                <button
                  type="button"
                  className="reg-link"
                  onClick={() => {
                    setPacienteId('');
                    setNomeNovoPaciente('');
                    setCpfNovoPaciente('');
                  }}
                >
                  Escolher paciente cadastrado
                </button>
              </div>
            ) : (
              <label className="reg-campo" htmlFor="reg-paciente">
                <span>Paciente</span>
                <select
                  id="reg-paciente"
                  value={pacienteId}
                  disabled={carregandoListas || falhas.pacientes}
                  aria-invalid={invalido(!pacienteId)}
                  onChange={(e) => setPacienteId(e.target.value)}
                >
                  <option value="">{opcaoInicial(falhas.pacientes, false, '')}</option>
                  {pacientes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                  <option value={NOVO_PACIENTE}>Cadastrar</option>
                </select>
                {semPacientes && <small>Nenhum paciente cadastrado. Escolha “Cadastrar”.</small>}
              </label>
            )}

            <label className="reg-campo" htmlFor="reg-cpf">
              <span>CPF</span>
              {cadastrandoPaciente ? (
                <input
                  id="reg-cpf"
                  value={cpfNovoPaciente}
                  inputMode="numeric"
                  placeholder="000.000.000-00"
                  autoComplete="off"
                  aria-invalid={tentouEnviar && !cpfNovoValido}
                  onChange={(e) => setCpfNovoPaciente(formatarCpf(e.target.value))}
                />
              ) : (
                <input
                  id="reg-cpf"
                  value={paciente ? formatarCpf(paciente.cpf) : ''}
                  placeholder="Preenchido ao escolher o paciente"
                  readOnly
                  tabIndex={-1}
                />
              )}
            </label>

            <label className="reg-campo" htmlFor="reg-tipo">
              <span>Tipo de paciente</span>
              <select
                id="reg-tipo"
                value={pacienteTipo}
                aria-invalid={invalido(!pacienteTipo)}
                onChange={(e) => setPacienteTipo(e.target.value as TipoPaciente)}
              >
                <option value="">Selecione...</option>
                <option value="PARTICULAR">Particular</option>
                <option value="CONVENIO">Convênio</option>
              </select>
            </label>
          </div>
        </fieldset>

        <fieldset className="reg-secao" disabled={enviando}>
          <legend>Procedimento</legend>
          <div className="reg-grid">
            <label className="reg-campo reg-largo" htmlFor="reg-procedimento">
              <span>Procedimento</span>
              <select
                id="reg-procedimento"
                value={procedimentoId}
                disabled={carregandoListas || falhas.procedimentos || semProcedimentos}
                aria-invalid={invalido(!procedimentoId)}
                onChange={(e) => selecionarProcedimento(e.target.value)}
              >
                <option value="">
                  {opcaoInicial(falhas.procedimentos, semProcedimentos, 'Nenhum procedimento ativo')}
                </option>
                {procedimentos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
              </select>
              {semProcedimentos && <small>Cadastre ou ative um procedimento para registrar serviços.</small>}
            </label>
          </div>
        </fieldset>

        <fieldset className="reg-secao" disabled={enviando}>
          <legend>Financeiro</legend>
          <div className="reg-grid">
            <label className="reg-campo" htmlFor="reg-valor">
              <span>Valor bruto</span>
              <span className="reg-adorno">
                <span aria-hidden="true">R$</span>
                <input
                  id="reg-valor"
                  inputMode="decimal"
                  value={valorBruto}
                  placeholder="0,00"
                  aria-invalid={invalido(!valorBrutoValido)}
                  onChange={(e) => setValorBruto(e.target.value)}
                />
              </span>
            </label>

            <label className="reg-campo" htmlFor="reg-desconto">
              <span>Desconto</span>
              <span className="reg-adorno sufixo">
                <input
                  id="reg-desconto"
                  inputMode="decimal"
                  value={desconto}
                  placeholder="0"
                  aria-invalid={tentouEnviar && !percentualValido(desconto)}
                  onChange={(e) => setDesconto(e.target.value)}
                />
                <span aria-hidden="true">%</span>
              </span>
            </label>

            <label className="reg-campo" htmlFor="reg-taxa">
              <span>Taxa</span>
              <span className="reg-adorno sufixo">
                <input
                  id="reg-taxa"
                  inputMode="decimal"
                  value={taxa}
                  placeholder="0"
                  aria-invalid={tentouEnviar && !percentualValido(taxa)}
                  aria-describedby="reg-taxa-dica"
                  onChange={(e) => setTaxa(e.target.value)}
                />
                <span aria-hidden="true">%</span>
              </span>
            </label>
          </div>
          <p id="reg-taxa-dica" className="reg-dica">
            Desconto e taxa são aplicados juntos sobre o valor bruto.
          </p>
        </fieldset>

        <fieldset className="reg-secao" disabled={enviando}>
          <legend>Pagamento</legend>
          <div className="reg-grid">
            <label className="reg-campo" htmlFor="reg-data">
              <span>Data</span>
              <input
                id="reg-data"
                type="date"
                value={data}
                max={hojeIso()}
                aria-invalid={invalido(!data)}
                onChange={(e) => setData(e.target.value)}
              />
            </label>

            <label className="reg-campo" htmlFor="reg-forma">
              <span>Forma de pagamento</span>
              <select
                id="reg-forma"
                value={formaPagamento}
                aria-invalid={invalido(!formaPagamento)}
                onChange={(e) => setFormaPagamento(e.target.value as FormaPagamento)}
              >
                <option value="">Selecione...</option>
                {FORMAS_PAGAMENTO.map((f) => (
                  <option key={f.valor} value={f.valor}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </fieldset>

        <label className="reg-check" htmlFor="reg-insumo">
          <input
            id="reg-insumo"
            type="checkbox"
            checked={insumosClinica}
            disabled={enviando}
            onChange={(e) => setInsumosClinica(e.target.checked)}
          />
          <span>Insumos utilizados foram fornecidos pela clínica</span>
        </label>

        <div className="reg-acoes">
          <button type="submit" className="reg-btn" disabled={enviando || carregandoListas}>
            {enviando ? 'Registrando…' : 'Registrar serviço'}
          </button>
        </div>
      </form>
    </Layout>
  );
}
