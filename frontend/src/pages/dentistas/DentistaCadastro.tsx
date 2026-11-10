
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import IconButton from '../../components/IconButton';
import { ChevronLeftIcon } from '../../components/icons';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../services/api';
import { cadastrarDentista } from '../../services/dentistas';
import type { DadosDentista } from '../../types';
import DentistaForm from './DentistaForm';

export default function DentistaCadastro() {
  const navigate = useNavigate();
  const toast = useToast();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function cadastrar(dados: DadosDentista) {
    setEnviando(true);
    setErro(null);

    try {
      const novo = await cadastrarDentista(dados);

      toast.sucesso(`Dentista "${novo.nome}" cadastrado com sucesso.`);
      navigate(`/dentistas/${novo.id}`);
    } catch (error) {
      setErro(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível cadastrar o dentista. Tente novamente.',
      );
      setEnviando(false);
    }
  }

  return (
    <Layout
      title="Cadastro de dentista"
      subtitle="Preencha os dados do profissional para cadastrar no sistema"
    >
      <div className="proc-form-page dentist-form-page">
        <div className="proc-form-head">
          <div>
            <h2 className="proc-form-title">Dados do dentista</h2>
            <p className="proc-form-sub">
              Preencha os campos abaixo para cadastrar um novo profissional no sistema.
            </p>
          </div>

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

        <DentistaForm
          enviando={enviando}
          erroServidor={erro}
          onSubmit={cadastrar}
        />
      </div>
    </Layout>
  );
}
