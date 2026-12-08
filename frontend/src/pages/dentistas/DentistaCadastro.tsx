import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import IconButton from '../../components/IconButton';
import Layout from '../../components/Layout';
import ProfilePhotoField from '../../components/ProfilePhotoField';
import { AlertIcon, ChevronLeftIcon, PlusIcon, SearchIcon, ToothIcon } from '../../components/icons';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../services/api';
import { mensagemErro, normalizarBusca } from '../../services/comum';
import { cadastrarDentista, enviarFotoDentista } from '../../services/dentistas';
import { listarProcedimentos } from '../../services/procedimentos';
import type { DadosDentista, Procedimento } from '../../types';

interface Repasse {
  padrao: string;
  insumo: string;
}

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function converterPercentual(valor: string): number {
  return Number(valor.trim().replace(',', '.'));
}

function percentualValido(valor: string): boolean {
  const numero = converterPercentual(valor);
  return valor.trim() !== '' && Number.isFinite(numero) && numero >= 0 && numero <= 100;
}

function opcionalValido(valor: string): boolean {
  return !valor.trim() || percentualValido(valor);
}

export default function DentistaCadastro() {
  const navigate = useNavigate();
  const toast = useToast();

  const [etapa, setEtapa] = useState<1 | 2>(1);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [tentouEtapa1, setTentouEtapa1] = useState(false);
  const [tentouEtapa2, setTentouEtapa2] = useState(false);

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [cro, setCro] = useState('');
  const [especialidades, setEspecialidades] = useState('');
  const [arquivoFoto, setArquivoFoto] = useState<File | null>(null);
  const [repassePadrao, setRepassePadrao] = useState('');
  const [repasseInsumo, setRepasseInsumo] = useState('');
  const [banco, setBanco] = useState('');
  const [agencia, setAgencia] = useState('');
  const [conta, setConta] = useState('');
  const [pix, setPix] = useState('');

  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [carregandoProcedimentos, setCarregandoProcedimentos] = useState(true);
  const [erroProcedimentos, setErroProcedimentos] = useState<string | null>(null);
  const [tentativaProcedimentos, setTentativaProcedimentos] = useState(0);
  const [busca, setBusca] = useState('');
  const [selecionados, setSelecionados] = useState<Record<string, Repasse>>({});

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      setCarregandoProcedimentos(true);
      setErroProcedimentos(null);
      try {
        const lista = await listarProcedimentos();
        if (ativo) setProcedimentos(lista.filter((p) => p.ativo).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')));
      } catch (e) {
        if (ativo) setErroProcedimentos(e instanceof ApiError ? e.message : 'Não foi possível carregar os procedimentos.');
      } finally {
        if (ativo) setCarregandoProcedimentos(false);
      }
    }

    void carregar();

    return () => {
      ativo = false;
    };
  }, [tentativaProcedimentos]);

  const listaEspecialidades = especialidades
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  const visiveis = useMemo(() => {
    const termo = normalizarBusca(busca);
    return procedimentos.filter((p) => !termo || normalizarBusca(p.nome).includes(termo));
  }, [procedimentos, busca]);

  const idsSelecionados = Object.keys(selecionados);

  function continuar(event: FormEvent) {
    event.preventDefault();
    setTentouEtapa1(true);

    if (
      !nome.trim() ||
      !email.trim() ||
      !cro.trim() ||
      listaEspecialidades.length === 0 ||
      !repassePadrao.trim() ||
      !repasseInsumo.trim()
    ) {
      setErro('Preencha os campos obrigatórios.');
      return;
    }
    if (!EMAIL_VALIDO.test(email.trim())) {
      setErro('Formato de e-mail inválido.');
      return;
    }
    if (!percentualValido(repassePadrao) || !percentualValido(repasseInsumo)) {
      setErro('Os percentuais de repasse devem estar entre 0 e 100.');
      return;
    }

    setErro(null);
    setEtapa(2);
  }

  function voltarParaDados() {
    setErro(null);
    setTentouEtapa2(false);
    setEtapa(1);
  }

  function alternarProcedimento(id: string) {
    setErro(null);
    setSelecionados((atuais) => {
      if (id in atuais) {
        const restantes = { ...atuais };
        delete restantes[id];
        return restantes;
      }
      return { ...atuais, [id]: { padrao: '', insumo: '' } };
    });
  }

  function atualizarRepasse(id: string, campo: keyof Repasse, valor: string) {
    setSelecionados((atuais) => ({ ...atuais, [id]: { ...atuais[id], [campo]: valor } }));
  }

  async function cadastrar() {
    setTentouEtapa2(true);

    if (idsSelecionados.length === 0) {
      setErro('É necessário selecionar pelo menos um procedimento');
      return;
    }
    if (idsSelecionados.some((id) => !opcionalValido(selecionados[id].padrao) || !opcionalValido(selecionados[id].insumo))) {
      setErro('Valor inválido');
      return;
    }

    const dados: DadosDentista = {
      nome: nome.trim(),
      email: email.trim(),
      cro: cro.trim(),
      especialidade: listaEspecialidades,
      contratos: idsSelecionados.map((id) => ({
        procedimentoId: id,
        porcentagemPadrao: converterPercentual(selecionados[id].padrao.trim() || repassePadrao),
        porcentagemComInsumoClinica: converterPercentual(selecionados[id].insumo.trim() || repasseInsumo),
      })),
    };

    if (banco.trim() || agencia.trim() || conta.trim() || pix.trim()) {
      dados.dadosBancarios = {
        ...(banco.trim() && { banco: banco.trim() }),
        ...(agencia.trim() && { agencia: agencia.trim() }),
        ...(conta.trim() && { conta: conta.trim() }),
        ...(pix.trim() && { pix: pix.trim() }),
      };
    }

    setErro(null);
    setEnviando(true);

    try {
      let novo = await cadastrarDentista(dados);
      if (arquivoFoto) {
        try {
          novo = await enviarFotoDentista(novo.id, arquivoFoto);
        } catch (e) {
          toast.erro(`Dentista cadastrado, mas ${mensagemErro(e, 'enviar a foto do dentista')} Você poderá tentar novamente na edição.`);
          navigate(`/dentistas/${novo.id}`);
          return;
        }
      }

      toast.sucesso(`Dentista "${novo.nome}" cadastrado com sucesso.`);
      navigate(`/dentistas/${novo.id}`);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível cadastrar o dentista. Tente novamente.');
      setEnviando(false);
    }
  }

  const alerta = erro && (
    <div className="proc-alert dc-alerta" role="alert">
      <AlertIcon className="proc-alert-icon" />
      <span>{erro}</span>
    </div>
  );

  return (
    <Layout title="Cadastro de dentista" subtitle="Preencha os dados do profissional para cadastrar no sistema">
      <div className="proc-page dentista-cadastro">
        {etapa === 1 ? (
          <>
            <div className="proc-form-head">
              <div>
                <h2 className="proc-form-title">Dados do dentista</h2>
                <p className="proc-form-sub">Preencha os campos abaixo para cadastrar um novo profissional no sistema.</p>
              </div>
              <div className="icon-group">
                <IconButton label="Voltar para dentistas" size="lg" onClick={() => navigate('/dentistas')}>
                  <ChevronLeftIcon />
                </IconButton>
              </div>
            </div>

            {alerta}

            <form className="proc-card dentist-form editavel" onSubmit={continuar} noValidate>
              <fieldset>
                <h3 className="dentist-subheading">Identificação</h3>
                <div className="dentist-fields-grid">
                  <div className="proc-field">
                    <label htmlFor="dentista-nome">Nome *</label>
                    <input
                      id="dentista-nome"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      placeholder="Digite o nome completo"
                      aria-required
                      aria-invalid={tentouEtapa1 && !nome.trim()}
                      maxLength={120}
                    />
                  </div>

                  <div className="proc-field">
                    <label htmlFor="dentista-email">E-mail *</label>
                    <input
                      id="dentista-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Digite o e-mail do profissional"
                      aria-required
                      aria-invalid={tentouEtapa1 && !EMAIL_VALIDO.test(email.trim())}
                      maxLength={254}
                    />
                  </div>

                  <div className="proc-field">
                    <label htmlFor="dentista-cro">CRO *</label>
                    <input
                      id="dentista-cro"
                      value={cro}
                      onChange={(e) => setCro(e.target.value)}
                      placeholder="Número do CRO e estado"
                      aria-required
                      aria-invalid={tentouEtapa1 && !cro.trim()}
                      maxLength={40}
                    />
                  </div>

                  <div className="proc-field">
                    <label htmlFor="dentista-especialidade">Especialidade *</label>
                    <input
                      id="dentista-especialidade"
                      value={especialidades}
                      onChange={(e) => setEspecialidades(e.target.value)}
                      placeholder="Informe a especialidade"
                      aria-required
                      aria-invalid={tentouEtapa1 && listaEspecialidades.length === 0}
                      aria-describedby="dentista-especialidade-dica"
                      maxLength={300}
                    />
                    <small id="dentista-especialidade-dica">Separe mais de uma especialidade por vírgula.</small>
                  </div>
                </div>

                <ProfilePhotoField
                  nome={nome}
                  arquivo={arquivoFoto}
                  removerFoto={false}
                  onArquivoChange={setArquivoFoto}
                  onRemoverFotoChange={() => undefined}
                />

                <h3 className="dentist-subheading">Configurações</h3>
                <div className="dentist-fields-grid">
                  <div className="proc-field">
                    <label htmlFor="dentista-repasse-padrao">Acordo de repasse padrão (%) *</label>
                    <input
                      id="dentista-repasse-padrao"
                      inputMode="decimal"
                      value={repassePadrao}
                      onChange={(e) => setRepassePadrao(e.target.value)}
                      placeholder="Informe o percentual de repasse"
                      aria-required
                      aria-invalid={tentouEtapa1 && !percentualValido(repassePadrao)}
                    />
                  </div>

                  <div className="proc-field">
                    <label htmlFor="dentista-repasse-insumo">Repasse com insumo da clínica (%) *</label>
                    <input
                      id="dentista-repasse-insumo"
                      inputMode="decimal"
                      value={repasseInsumo}
                      onChange={(e) => setRepasseInsumo(e.target.value)}
                      placeholder="Informe o percentual com insumo"
                      aria-required
                      aria-invalid={tentouEtapa1 && !percentualValido(repasseInsumo)}
                    />
                  </div>
                </div>

                <h3 className="dentist-subheading">Dados bancários</h3>
                <div className="dentist-fields-grid">
                  <div className="proc-field">
                    <label htmlFor="dentista-banco">Banco</label>
                    <input id="dentista-banco" value={banco} onChange={(e) => setBanco(e.target.value)} placeholder="Nome do banco" />
                  </div>
                  <div className="proc-field">
                    <label htmlFor="dentista-agencia">Agência</label>
                    <input
                      id="dentista-agencia"
                      value={agencia}
                      onChange={(e) => setAgencia(e.target.value)}
                      placeholder="Número da agência"
                    />
                  </div>
                  <div className="proc-field">
                    <label htmlFor="dentista-conta">Conta</label>
                    <input id="dentista-conta" value={conta} onChange={(e) => setConta(e.target.value)} placeholder="Número da conta" />
                  </div>
                  <div className="proc-field">
                    <label htmlFor="dentista-pix">Chave PIX</label>
                    <input id="dentista-pix" value={pix} onChange={(e) => setPix(e.target.value)} placeholder="Chave PIX" />
                  </div>
                </div>

                <div className="dc-rodape">
                  <small>* Campos obrigatórios</small>
                  <button type="submit" className="dc-btn">
                    Continuar
                  </button>
                </div>
              </fieldset>
            </form>
          </>
        ) : (
          <>
            <div className="proc-form-head">
              <div>
                <h2 className="proc-form-title">Procedimentos que o profissional realiza</h2>
                <p className="proc-form-sub">
                  Selecione os procedimentos que o dentista realiza para cadastrar um novo profissional no sistema.
                </p>
              </div>
              <div className="dc-acoes">
                <div className="icon-group">
                  <IconButton label="Voltar para os dados do dentista" size="lg" onClick={voltarParaDados}>
                    <ChevronLeftIcon />
                  </IconButton>
                </div>
                <div className="dc-moldura">
                  <button
                    type="button"
                    className="dc-btn"
                    disabled={enviando || carregandoProcedimentos || Boolean(erroProcedimentos)}
                    onClick={() => void cadastrar()}
                  >
                    {enviando ? 'Cadastrando…' : 'Cadastrar'}
                  </button>
                </div>
              </div>
            </div>

            <label className="proc-search">
              <SearchIcon className="proc-search-icon" />
              <span className="sr-only">Buscar procedimento</span>
              <input
                type="search"
                placeholder="Buscar procedimento…"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                disabled={procedimentos.length === 0}
              />
            </label>

            {alerta}

            {erroProcedimentos && (
              <div className="proc-alert" role="alert">
                <span>{erroProcedimentos}</span>
                <button type="button" className="proc-link-btn" onClick={() => setTentativaProcedimentos((n) => n + 1)}>
                  Tentar novamente
                </button>
              </div>
            )}

            {carregandoProcedimentos && (
              <ul className="proc-list" aria-busy="true" aria-label="Carregando procedimentos">
                {[0, 1, 2].map((i) => (
                  <li key={i} className="proc-row proc-row-skeleton">
                    <span className="skeleton-bar" />
                  </li>
                ))}
              </ul>
            )}

            {!carregandoProcedimentos && !erroProcedimentos && procedimentos.length === 0 && (
              <section className="proc-empty">
                <span className="proc-empty-icon">
                  <ToothIcon />
                </span>
                <h3>Nenhum procedimento cadastrado</h3>
                <p>Cadastre o primeiro procedimento para começar a gerenciar os profissionais da clínica.</p>
                <Link to="/procedimentos/novo" className="proc-btn dc-btn-link">
                  <PlusIcon className="proc-btn-icon" />
                  Cadastrar procedimento
                </Link>
              </section>
            )}

            {!carregandoProcedimentos && procedimentos.length > 0 && visiveis.length === 0 && (
              <p className="proc-no-results">Nenhum procedimento encontrado para “{busca.trim()}”.</p>
            )}

            {!carregandoProcedimentos && visiveis.length > 0 && (
              <ul className="proc-list dc-lista">
                {visiveis.map((p) => {
                  const repasse = selecionados[p.id];
                  return (
                    <li key={p.id} className={'dc-item' + (repasse ? ' selecionado' : '')}>
                      <button
                        type="button"
                        className="dc-item-nome"
                        aria-pressed={Boolean(repasse)}
                        disabled={enviando}
                        onClick={() => alternarProcedimento(p.id)}
                      >
                        {p.nome}
                      </button>

                      {repasse && (
                        <div className="dc-item-campos">
                          <div className="proc-field">
                            <label htmlFor={`dc-padrao-${p.id}`}>Repasse padrão para o procedimento (%)</label>
                            <input
                              id={`dc-padrao-${p.id}`}
                              inputMode="decimal"
                              value={repasse.padrao}
                              placeholder={`Padrão (${repassePadrao}%)`}
                              disabled={enviando}
                              aria-invalid={tentouEtapa2 && !opcionalValido(repasse.padrao)}
                              onChange={(e) => atualizarRepasse(p.id, 'padrao', e.target.value)}
                            />
                          </div>
                          <div className="proc-field">
                            <label htmlFor={`dc-insumo-${p.id}`}>Repasse com insumo da clínica (%)</label>
                            <input
                              id={`dc-insumo-${p.id}`}
                              inputMode="decimal"
                              value={repasse.insumo}
                              placeholder={`Padrão (${repasseInsumo}%)`}
                              disabled={enviando}
                              aria-invalid={tentouEtapa2 && !opcionalValido(repasse.insumo)}
                              onChange={(e) => atualizarRepasse(p.id, 'insumo', e.target.value)}
                            />
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
