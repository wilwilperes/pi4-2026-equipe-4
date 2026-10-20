import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import IconButton from '../../components/IconButton';
import { AlertIcon, ChevronLeftIcon } from '../../components/icons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { mensagemErro } from '../../services/comum';
import { cadastrarProcedimento } from '../../services/procedimentos';
import type { DadosProcedimento } from '../../types';
import ProcedimentoForm from './ProcedimentoForm';

export default function ProcedimentoCadastro() {
  const { user } = useAuth();
  const isAdmin = user?.funcoes.includes('ADMIN') ?? false;
  const navigate = useNavigate();
  const toast = useToast();
  const [enviando, setEnviando] = useState(false);

  async function cadastrar(dados: DadosProcedimento) {
    setEnviando(true);
    try {
      const novo = await cadastrarProcedimento(dados);
      toast.sucesso(`Procedimento “${novo.nome}” cadastrado com sucesso.`);
      navigate(`/procedimentos/${novo.id}`);
    } catch (e) {
      toast.erro(mensagemErro(e, 'cadastrar o procedimento'));
      setEnviando(false);
    }
  }

  return (
    <Layout title="Cadastro de procedimento" subtitle="Informe os dados do novo procedimento para incluí-lo na clínica">
      <div className="proc-form-page">
        <div className="proc-form-head">
          <div>
            <h2 className="proc-form-title">Cadastro de procedimento</h2>
            <p className="proc-form-sub">Informe os dados do novo procedimento para incluí-lo na clínica</p>
          </div>
          <div className="icon-group">
            <IconButton label="Voltar para procedimentos" size="lg" onClick={() => navigate('/procedimentos')}>
              <ChevronLeftIcon />
            </IconButton>
          </div>
        </div>

        {!isAdmin && (
          <div className="proc-alert" role="alert">
            <AlertIcon className="proc-alert-icon" />
            Apenas administradores podem cadastrar procedimentos.
          </div>
        )}

        <ProcedimentoForm
          bloqueado={!isAdmin}
          enviando={enviando}
          submitLabel="Cadastrar procedimento"
          enviandoLabel="Cadastrando…"
          onSubmit={cadastrar}
          autoFocus
        />
      </div>
    </Layout>
  );
}
