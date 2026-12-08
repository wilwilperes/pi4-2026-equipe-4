import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog';
import { AlertaErro } from '../../components/EstadosTela';
import IconButton from '../../components/IconButton';
import ProfilePhoto from '../../components/ProfilePhoto';
import { PencilIcon, PlusIcon, SearchIcon, TrashIcon, UserIcon } from '../../components/icons';
import Layout from '../../components/Layout';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../services/api';
import { mensagemErro, normalizarBusca } from '../../services/comum';
import { excluirPaciente, listarPacientes, mascararCpf, somenteDigitos } from '../../services/pacientes';
import type { Paciente } from '../../types';

export default function PacientesLista() {
  const navigate = useNavigate();
  const toast = useToast();

  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [busca, setBusca] = useState('');
  const [paraExcluir, setParaExcluir] = useState<Paciente | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      setCarregando(true);
      setErro(null);
      try {
        const lista = await listarPacientes();
        if (ativo) setPacientes(lista);
      } catch (e) {
        if (ativo) setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar os pacientes.');
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void carregar();

    return () => {
      ativo = false;
    };
  }, [tentativa]);

  async function excluir() {
    if (!paraExcluir) return;
    setExcluindo(true);
    try {
      await excluirPaciente(paraExcluir.id);
      setPacientes((lista) => lista.filter((p) => p.id !== paraExcluir.id));
      toast.sucesso(`Paciente “${paraExcluir.nome}” excluído com sucesso.`);
    } catch (e) {
      toast.erro(mensagemErro(e, 'excluir o paciente'));
    } finally {
      setExcluindo(false);
      setParaExcluir(null);
    }
  }

  const visiveis = useMemo(() => {
    const termo = normalizarBusca(busca);
    const digitos = somenteDigitos(busca);
    if (!termo) return pacientes;
    return pacientes.filter(
      (p) => normalizarBusca(p.nome).includes(termo) || (digitos.length > 0 && somenteDigitos(p.cpf).includes(digitos)),
    );
  }, [pacientes, busca]);

  const vazio = !carregando && !erro && pacientes.length === 0;

  return (
    <Layout title="Pacientes" subtitle="Cadastre e gerencie os pacientes atendidos na clínica">
      <div className="proc-page">
        <div className="proc-toolbar">
          <h2 className="proc-section-title">Pacientes</h2>
          <Link to="/pacientes/novo" className="proc-btn">
            <PlusIcon className="proc-btn-icon" />
            Cadastrar paciente
          </Link>
        </div>

        <label className="proc-search">
          <SearchIcon className="proc-search-icon" />
          <span className="sr-only">Buscar paciente</span>
          <input
            type="search"
            placeholder="Buscar por nome ou CPF…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            disabled={vazio}
          />
        </label>

        {erro && <AlertaErro mensagem={erro} onTentarNovamente={() => setTentativa((n) => n + 1)} />}

        {carregando && (
          <ul className="proc-list" aria-busy="true" aria-label="Carregando pacientes">
            {[0, 1, 2, 3].map((i) => (
              <li key={i} className="proc-row proc-row-skeleton">
                <span className="skeleton-bar" />
              </li>
            ))}
          </ul>
        )}

        {vazio && (
          <section className="proc-empty">
            <span className="proc-empty-icon">
              <UserIcon />
            </span>
            <h3>Nenhum paciente cadastrado</h3>
            <p>Cadastre o primeiro paciente para poder registrar os serviços realizados na clínica.</p>
            <Link to="/pacientes/novo" className="proc-btn">
              <PlusIcon className="proc-btn-icon" />
              Cadastrar paciente
            </Link>
          </section>
        )}

        {!carregando && !erro && pacientes.length > 0 && (
          visiveis.length === 0 ? (
            <p className="proc-no-results">Nenhum paciente encontrado para “{busca.trim()}”.</p>
          ) : (
            <ul className="proc-list">
              {visiveis.map((p) => (
                <li key={p.id}>
                  <div
                    className="proc-row"
                    role="link"
                    tabIndex={0}
                    onClick={() => navigate(`/pacientes/${p.id}`)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') navigate(`/pacientes/${p.id}`);
                    }}
                    aria-label={`${p.nome} — ver detalhes`}
                  >
                    <div className="profile-list-primary">
                      <ProfilePhoto nome={p.nome} fotoUrl={p.fotoUrl} className="profile-photo-list" />
                      <span className="proc-row-name">
                        {p.nome}
                        <span className="patient-row-cpf">CPF {mascararCpf(p.cpf)}</span>
                      </span>
                    </div>
                    <div className="proc-row-end">
                      <div className="proc-row-actions">
                        <IconButton label={`Editar ${p.nome}`} onClick={() => navigate(`/pacientes/${p.id}?editar=1`)}>
                          <PencilIcon />
                        </IconButton>
                        <IconButton label={`Excluir ${p.nome}`} variante="perigo" onClick={() => setParaExcluir(p)}>
                          <TrashIcon />
                        </IconButton>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )
        )}
      </div>

      <ConfirmDialog
        aberto={paraExcluir !== null}
        titulo="Excluir paciente?"
        confirmarLabel="Sim, excluir"
        processando={excluindo}
        onConfirmar={excluir}
        onCancelar={() => setParaExcluir(null)}
      >
        <p>
          Os dados pessoais de <b>{paraExcluir?.nome}</b> serão anonimizados, conforme a LGPD, e o paciente deixará de
          aparecer na lista.
        </p>
        <p>Os atendimentos já registrados continuam no histórico, sem identificar o paciente.</p>
      </ConfirmDialog>
    </Layout>
  );
}
