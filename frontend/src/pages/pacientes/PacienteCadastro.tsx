import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import IconButton from '../../components/IconButton';
import { ChevronLeftIcon } from '../../components/icons';
import Layout from '../../components/Layout';
import { useToast } from '../../context/ToastContext';
import { mensagemErro } from '../../services/comum';
import { cadastrarPaciente } from '../../services/pacientes';
import type { DadosPaciente } from '../../types';
import PacienteForm from './PacienteForm';

export default function PacienteCadastro() {
  const navigate = useNavigate();
  const toast = useToast();
  const [enviando, setEnviando] = useState(false);

  async function cadastrar(dados: DadosPaciente) {
    setEnviando(true);
    try {
      const novo = await cadastrarPaciente(dados);
      toast.sucesso(`Paciente “${novo.nome}” cadastrado com sucesso.`);
      navigate(`/pacientes/${novo.id}`);
    } catch (e) {
      toast.erro(mensagemErro(e, 'cadastrar o paciente'));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Layout title="Cadastro de paciente" subtitle="Informe os dados do paciente para incluí-lo na clínica">
      <div className="proc-form-page">
        <div className="proc-form-head">
          <div>
            <h2 className="proc-form-title">Cadastro de paciente</h2>
            <p className="proc-form-sub">Informe os dados do paciente para incluí-lo na clínica</p>
          </div>
          <div className="icon-group">
            <IconButton label="Voltar para pacientes" size="lg" onClick={() => navigate('/pacientes')}>
              <ChevronLeftIcon />
            </IconButton>
          </div>
        </div>

        <PacienteForm
          enviando={enviando}
          submitLabel="Cadastrar paciente"
          enviandoLabel="Cadastrando…"
          onSubmit={cadastrar}
          autoFocus
        />
      </div>
    </Layout>
  );
}
