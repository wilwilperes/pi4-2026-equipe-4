
import { useEffect, useState, type FormEvent } from 'react';
import { AlertIcon } from '../../components/icons';
import ProfilePhotoField from '../../components/ProfilePhotoField';
import { listarProcedimentos } from '../../services/procedimentos';
import type {
  DadosDentista,
  Procedimento,
  Profissional,
} from '../../types';

interface DentistaFormProps {
  inicial?: Profissional;
  somenteLeitura?: boolean;
  enviando?: boolean;
  erroServidor?: string | null;
  submitLabel?: string;
  onSubmit: (dados: DadosDentista, foto: File | null, removerFoto: boolean) => void;
  onCancelar?: () => void;
}

interface CamposContrato {
  porcentagemPadrao: string;
  porcentagemComInsumoClinica: string;
}

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function converterPercentual(valor: string): number {
  return Number(valor.trim().replace(',', '.'));
}

function percentualValido(valor: string): boolean {
  const numero = converterPercentual(valor);
  return valor.trim() !== '' &&
    Number.isFinite(numero) &&
    numero >= 0 &&
    numero <= 100;
}

export default function DentistaForm({
  inicial,
  somenteLeitura = false,
  enviando = false,
  erroServidor,
  submitLabel = 'Cadastrar dentista',
  onSubmit,
  onCancelar,
}: DentistaFormProps) {
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [email, setEmail] = useState(inicial?.email ?? '');
  const [cro, setCro] = useState(inicial?.cro ?? '');
  const [especialidades, setEspecialidades] = useState(
    inicial?.especialidade.join(', ') ?? '',
  );

  const [banco, setBanco] = useState(inicial?.dadosBancarios?.banco ?? '');
  const [agencia, setAgencia] = useState(inicial?.dadosBancarios?.agencia ?? '');
  const [conta, setConta] = useState(inicial?.dadosBancarios?.conta ?? '');
  const [pix, setPix] = useState(inicial?.dadosBancarios?.pix ?? '');

  const [contratos, setContratos] = useState<Record<string, CamposContrato>>(
    () => {
      const iniciais: Record<string, CamposContrato> = {};

      inicial?.contratos?.forEach((contrato) => {
        iniciais[contrato.procedimentoId] = {
          porcentagemPadrao: String(contrato.porcentagemPadrao),
          porcentagemComInsumoClinica: String(
            contrato.porcentagemComInsumoClinica,
          ),
        };
      });

      return iniciais;
    },
  );

  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [erroProcedimentos, setErroProcedimentos] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [tentouEnviar, setTentouEnviar] = useState(false);
  const [fotoSelecionada, setFotoSelecionada] = useState<File | null>(null);
  const [removerFoto, setRemoverFoto] = useState(false);

  const procedimentoIds = Object.keys(contratos);

  useEffect(() => {
    listarProcedimentos()
      .then(setProcedimentos)
      .catch(() =>
        setErroProcedimentos(
          'Não foi possível carregar os procedimentos. Tente novamente.',
        ),
      );
  }, []);

  function alternarProcedimento(id: string) {
    setContratos((atuais) => {
      if (id in atuais) {
        const atualizados = { ...atuais };
        delete atualizados[id];
        return atualizados;
      }

      return {
        ...atuais,
        [id]: {
          porcentagemPadrao: '',
          porcentagemComInsumoClinica: '',
        },
      };
    });
  }

  function atualizarContrato(
    id: string,
    campo: keyof CamposContrato,
    valor: string,
  ) {
    setContratos((atuais) => ({
      ...atuais,
      [id]: {
        ...atuais[id],
        [campo]: valor,
      },
    }));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTentouEnviar(true);

    const listaEspecialidades = especialidades
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    if (
      !nome.trim() ||
      !email.trim() ||
      !cro.trim() ||
      listaEspecialidades.length === 0 ||
      procedimentoIds.length === 0
    ) {
      setAviso('Preencha os campos obrigatórios.');
      return;
    }

    if (!EMAIL_VALIDO.test(email.trim())) {
      setAviso('Formato de e-mail inválido.');
      return;
    }

    const contratosInvalidos = procedimentoIds.some((id) => {
      const contrato = contratos[id];

      return (
        !percentualValido(contrato.porcentagemPadrao) ||
        !percentualValido(contrato.porcentagemComInsumoClinica)
      );
    });

    if (contratosInvalidos) {
      setAviso(
        'Informe os dois percentuais de repasse para cada procedimento, entre 0 e 100.',
      );
      return;
    }

    setAviso(null);

    const dados: DadosDentista = {
      nome: nome.trim(),
      email: email.trim(),
      cro: cro.trim(),
      especialidade: listaEspecialidades,
      contratos: procedimentoIds.map((id) => ({
        procedimentoId: id,
        porcentagemPadrao: converterPercentual(
          contratos[id].porcentagemPadrao,
        ),
        porcentagemComInsumoClinica: converterPercentual(
          contratos[id].porcentagemComInsumoClinica,
        ),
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

    onSubmit(dados, fotoSelecionada, removerFoto);
  }

  const erro = aviso ?? erroServidor;
  const obrigatorio = !somenteLeitura && (
    <span className="req" aria-hidden="true"> *</span>
  );

  return (
    <>
      {erro && (
        <div className="proc-alert centered" role="alert">
          <AlertIcon className="proc-alert-icon" />
          <span>{erro}</span>
          <AlertIcon className="proc-alert-icon" />
        </div>
      )}

      <form
        className={
          'proc-card dentist-form' + (somenteLeitura ? '' : ' editavel')
        }
        onSubmit={handleSubmit}
        noValidate
      >
        <fieldset disabled={enviando}>
          <h3 className="dentist-subheading">Identificação</h3>

          <div className="dentist-fields-grid">
            <div className="proc-field">
              <label htmlFor="dentista-nome">Nome{obrigatorio}</label>
              <input
                id="dentista-nome"
                value={nome}
                onChange={(event) => setNome(event.target.value)}
                placeholder="Digite o nome completo"
                readOnly={somenteLeitura}
                aria-required={!somenteLeitura}
                aria-invalid={tentouEnviar && !nome.trim()}
                maxLength={120}
              />
            </div>

            <div className="proc-field">
              <label htmlFor="dentista-email">E-mail{obrigatorio}</label>
              <input
                id="dentista-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Digite o e-mail do profissional"
                readOnly={somenteLeitura}
                aria-required={!somenteLeitura}
                aria-invalid={
                  tentouEnviar &&
                  (!email.trim() || !EMAIL_VALIDO.test(email.trim()))
                }
                maxLength={254}
              />
            </div>

            <div className="proc-field">
              <label htmlFor="dentista-cro">CRO{obrigatorio}</label>
              <input
                id="dentista-cro"
                value={cro}
                onChange={(event) => setCro(event.target.value)}
                placeholder="Número do CRO e estado"
                readOnly={somenteLeitura}
                aria-required={!somenteLeitura}
                aria-invalid={tentouEnviar && !cro.trim()}
                maxLength={40}
              />
            </div>

            <div className="proc-field">
              <label htmlFor="dentista-especialidade">
                Especialidades{obrigatorio}
              </label>
              <input
                id="dentista-especialidade"
                value={especialidades}
                onChange={(event) => setEspecialidades(event.target.value)}
                placeholder="Ex.: Ortodontia, Endodontia"
                readOnly={somenteLeitura}
                maxLength={300}
                aria-invalid={tentouEnviar && !especialidades.trim()}
              />
              {!somenteLeitura && (
                <small>Separe as especialidades por vírgula.</small>
              )}
            </div>
          </div>

          <ProfilePhotoField
            nome={nome}
            fotoUrl={inicial?.fotoUrl}
            arquivo={fotoSelecionada}
            removerFoto={removerFoto}
            somenteLeitura={somenteLeitura}
            onArquivoChange={setFotoSelecionada}
            onRemoverFotoChange={setRemoverFoto}
          />

          <h3 className="dentist-subheading">Dados bancários</h3>

          <div className="dentist-fields-grid">
            <div className="proc-field">
              <label htmlFor="dentista-banco">Banco</label>
              <input
                id="dentista-banco"
                value={banco}
                onChange={(event) => setBanco(event.target.value)}
                placeholder="Nome do banco"
                readOnly={somenteLeitura}
              />
            </div>

            <div className="proc-field">
              <label htmlFor="dentista-agencia">Agência</label>
              <input
                id="dentista-agencia"
                value={agencia}
                onChange={(event) => setAgencia(event.target.value)}
                placeholder="Número da agência"
                readOnly={somenteLeitura}
              />
            </div>

            <div className="proc-field">
              <label htmlFor="dentista-conta">Conta</label>
              <input
                id="dentista-conta"
                value={conta}
                onChange={(event) => setConta(event.target.value)}
                placeholder="Número da conta"
                readOnly={somenteLeitura}
              />
            </div>

            <div className="proc-field">
              <label htmlFor="dentista-pix">Chave PIX</label>
              <input
                id="dentista-pix"
                value={pix}
                onChange={(event) => setPix(event.target.value)}
                placeholder="Chave PIX"
                readOnly={somenteLeitura}
              />
            </div>
          </div>

          <h3 className="dentist-subheading">Configurações</h3>

          <div className="dentist-procedures">
            <div className="dentist-procedures-heading">
              <h3 className="dentist-subheading">
                Procedimentos que o profissional realiza{obrigatorio}
              </h3>

              {!somenteLeitura && (
                <span>
                  {procedimentoIds.length} selecionado(s) · marque os
                  procedimentos realizados pelo dentista
                </span>
              )}
            </div>

            {erroProcedimentos && (
              <p className="dentist-inline-error" role="alert">
                {erroProcedimentos}
              </p>
            )}

            {!erroProcedimentos &&
              procedimentos.every((procedimento) => !procedimento.ativo) && (
                <p className="dentist-inline-hint">
                  Nenhum procedimento ativo disponível para vincular.
                </p>
              )}

            <ul className="dentist-procedure-list">
              {[...procedimentos]
                .sort(
                  (a, b) =>
                    Number(b.ativo) - Number(a.ativo) ||
                    a.nome.localeCompare(b.nome, 'pt-BR'),
                )
                .map((procedimento) => {
                  const contrato = contratos[procedimento.id];
                  const selecionado = Boolean(contrato);

                  return (
                    <li key={procedimento.id}>
                      <label>
                        <span>
                          {procedimento.nome}
                          {!procedimento.ativo && (
                            <span className="badge-off dentist-procedure-off">
                              Desativado
                            </span>
                          )}
                        </span>

                        {!somenteLeitura && (
                          <span className="dentist-procedure-check">
                            Vincular ao dentista
                            <input
                              type="checkbox"
                              checked={selecionado}
                              disabled={!procedimento.ativo && !selecionado}
                              onChange={() =>
                                alternarProcedimento(procedimento.id)
                              }
                            />
                          </span>
                        )}

                        {somenteLeitura && selecionado && (
                          <span className="dentist-procedure-selected">
                            Vinculado
                          </span>
                        )}
                      </label>

                      {selecionado && !somenteLeitura && !procedimento.ativo && (
                        <p className="dentist-inline-hint">
                          Procedimento desativado: os percentuais não podem ser alterados, apenas desvinculados.
                        </p>
                      )}

                      {selecionado && (
                        <div className="dentist-fields-grid">
                          <div className="proc-field">
                            <label
                              htmlFor={`repasse-padrao-${procedimento.id}`}
                            >
                              Repasse padrão (%)
                            </label>
                            <input
                              id={`repasse-padrao-${procedimento.id}`}
                              inputMode="decimal"
                              value={contrato.porcentagemPadrao}
                              readOnly={somenteLeitura || !procedimento.ativo}
                              aria-invalid={
                                tentouEnviar &&
                                !percentualValido(
                                  contrato.porcentagemPadrao,
                                )
                              }
                              onChange={(event) =>
                                atualizarContrato(
                                  procedimento.id,
                                  'porcentagemPadrao',
                                  event.target.value,
                                )
                              }
                            />
                          </div>

                          <div className="proc-field">
                            <label
                              htmlFor={`repasse-insumo-${procedimento.id}`}
                            >
                              Repasse com insumo da clínica (%)
                            </label>
                            <input
                              id={`repasse-insumo-${procedimento.id}`}
                              inputMode="decimal"
                              value={contrato.porcentagemComInsumoClinica}
                              readOnly={somenteLeitura || !procedimento.ativo}
                              aria-invalid={
                                tentouEnviar &&
                                !percentualValido(
                                  contrato.porcentagemComInsumoClinica,
                                )
                              }
                              onChange={(event) =>
                                atualizarContrato(
                                  procedimento.id,
                                  'porcentagemComInsumoClinica',
                                  event.target.value,
                                )
                              }
                            />
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
            </ul>
          </div>

          {!somenteLeitura && (
            <div className="proc-form-actions dentist-form-actions">
              {onCancelar && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onCancelar}
                >
                  Cancelar
                </button>
              )}

              <button
                type="submit"
                className="proc-btn"
                disabled={enviando || Boolean(erroProcedimentos)}
              >
                {enviando ? 'Salvando…' : submitLabel}
              </button>
            </div>
          )}
        </fieldset>
      </form>
    </>
  );
}
