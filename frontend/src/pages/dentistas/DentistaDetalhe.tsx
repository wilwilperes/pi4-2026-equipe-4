
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Layout from '../../components/Layout';
import IconButton from '../../components/IconButton';
import { ChevronLeftIcon } from '../../components/icons';
import { ApiError } from '../../services/api';
import { buscarDentista } from '../../services/dentistas';
import { listarProcedimentos } from '../../services/procedimentos';
import type { Procedimento, Profissional } from '../../types';

export default function DentistaDetalhe() {
  const { id = '' } = useParams();
  const navigate = useNavigate();

  const [dentista, setDentista] = useState<Profissional | null>(null);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;

    Promise.all([buscarDentista(id), listarProcedimentos()])
      .then(([profissional, listaProcedimentos]) => {
        if (!ativo) return;

        setDentista(profissional);
        setProcedimentos(listaProcedimentos);

        if (!profissional) {
          setErro('Dentista não encontrado.');
        }
      })
      .catch((errorBusca) => {
        if (!ativo) return;

        setErro(
          errorBusca instanceof ApiError
            ? errorBusca.message
            : 'Não foi possível carregar os dados do dentista.',
        );
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [id]);

  const contratos = dentista?.contratos ?? [];

  return (
    <Layout
      title="Cirurgiões Dentistas"
      subtitle="Dados do profissional cadastrado no sistema"
    >
      <div className="proc-form-page dentist-form-page dentist-detail-page">
        <div className="dentist-detail-toolbar">
          {dentista ? (
            <span className={'status-pill' + (dentista.ativo ? '' : ' off')}>
              Status: {dentista.ativo ? 'Ativo' : 'Desativado'}
            </span>
          ) : (
            <span />
          )}

          <div className="icon-group">
            <IconButton
              label="Voltar para dentistas"
              size="lg"
              onClick={() => navigate('/dentistas')}
            >
              <ChevronLeftIcon />
            </IconButton>
          </div>
        </div>

        {erro && (
          <div className="proc-alert" role="alert">
            <span>{erro}</span>
            <Link to="/dentistas" className="proc-link-btn">
              Voltar para a lista
            </Link>
          </div>
        )}

        {carregando && (
          <div className="proc-card" aria-busy="true">
            {[0, 1, 2].map((item) => (
              <div key={item} className="proc-field">
                <span className="skeleton-bar short" />
                <span className="skeleton-bar tall" />
              </div>
            ))}
          </div>
        )}

        {dentista && (
          <section className="dentist-detail-card">
            <div className="dentist-profile">
              <span className="dentist-avatar">
                <span>{dentista.nome.trim().charAt(0).toUpperCase()}</span>
              </span>

              <div className="dentist-profile-main">
                <h2>{dentista.nome}</h2>
                <p>
                  Especialidade:{' '}
                  {dentista.especialidade.length > 0
                    ? dentista.especialidade.join(', ')
                    : 'Não informada'}
                </p>
                <p>{dentista.cro}</p>
              </div>

              <div className="dentist-repass">
                <span>Contratos</span>
                <strong>{contratos.length}</strong>
              </div>
            </div>

            <div className="dentist-detail-field">
              <span>E-mail</span>
              <p>{dentista.email || 'Não informado'}</p>
            </div>

            <div className="dentist-detail-field">
              <span>Dados bancários</span>
              {dentista.dadosBancarios &&
              Object.values(dentista.dadosBancarios).some(Boolean) ? (
                <>
                  {dentista.dadosBancarios.banco && (
                    <p>Banco: {dentista.dadosBancarios.banco}</p>
                  )}
                  {dentista.dadosBancarios.agencia && (
                    <p>Agência: {dentista.dadosBancarios.agencia}</p>
                  )}
                  {dentista.dadosBancarios.conta && (
                    <p>Conta: {dentista.dadosBancarios.conta}</p>
                  )}
                  {dentista.dadosBancarios.pix && (
                    <p>PIX: {dentista.dadosBancarios.pix}</p>
                  )}
                </>
              ) : (
                <p>Dados bancários não informados.</p>
              )}
            </div>

            <div className="dentist-detail-field">
              <span>Procedimentos contratados e percentuais de repasse</span>

              {contratos.length > 0 ? (
                <ul className="dentist-detail-procedures">
                  {contratos.map((contrato) => {
                    const procedimento = procedimentos.find(
                      (item) => item.id === contrato.procedimentoId,
                    );

                    return (
                      <li key={contrato.procedimentoId}>
                        <span>
                          {procedimento?.nome ?? 'Procedimento não encontrado'}
                        </span>

                        <span className="dentist-procedure-count">
                          Repasse padrão:{' '}
                          <b>{contrato.porcentagemPadrao}%</b>
                        </span>

                        <span className="dentist-procedure-count">
                          Com insumo da clínica:{' '}
                          <b>{contrato.porcentagemComInsumoClinica}%</b>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p>Nenhum procedimento contratado.</p>
              )}
            </div>
          </section>
        )}
      </div>
    </Layout>
  );
}
