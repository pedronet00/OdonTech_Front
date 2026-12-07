import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle, AlertTriangle, ArrowDown, ArrowUp, Cake, CalendarCheck, CalendarDays, CalendarPlus,
  CircleDollarSign, Clock, Info, RefreshCw, TrendingUp, UserRound, Users, Wallet, Activity, Check, Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../application/contexts/AuthContext';
import ApiClient, { ApiError } from '../../infrastructure/api/apiClient';
import { ERRO_SEM_CLINICA, obterDashboard } from '../../infrastructure/api/dashboardService';
import type { Dashboard as DashboardData, DashboardAgendamento, DashboardAlerta, DashboardHoje } from '../../domain/models/types';
import { OnboardingAssistente } from '../components/OnboardingAssistente';
import { Bloco, BlocoSkeleton, Contato, ProximosDiasChart } from '../components/dashboard/DashboardBlocks';
import {
  antesDe, dataIso, dataPorExtenso, diaMes, hora, moeda, percentual, plural, saudacao
} from '../components/dashboard/dashboardUtils';
import { statusKey, statusLabel } from '../components/agenda/agendaUtils';
import { errorMessage } from '../../utils/apiErrors';
import './Schedule.css';
import './Dashboard.css';

const ATUALIZAR_A_CADA_MS = 5 * 60_000;
/** Foco e visibilidade disparam juntos ao voltar para a aba: evita GETs repetidos em sequência. */
const INTERVALO_MINIMO_MS = 30_000;

type ErroDashboard = { mensagem: string; tipo: 'sem-clinica' | 'bloqueada' | 'outro' };

function classificarErro(err: unknown): ErroDashboard {
  const mensagem = errorMessage(err, 'Não foi possível carregar o painel.');
  if (err instanceof ApiError && err.status === 402) return { mensagem, tipo: 'bloqueada' };
  if (mensagem === ERRO_SEM_CLINICA) return { mensagem, tipo: 'sem-clinica' };
  return { mensagem, tipo: 'outro' };
}

/** "3 confirmados · 1 falta" (só os status com valor). */
function resumoStatus(p: DashboardHoje['porStatus']): string {
  const partes = [
    p.agendados && `${p.agendados} a confirmar`,
    p.confirmados && plural(p.confirmados, 'confirmado'),
    p.emAtendimento && `${p.emAtendimento} em atendimento`,
    p.realizados && plural(p.realizados, 'atendido'),
    p.faltas && plural(p.faltas, 'falta'),
    p.cancelados && plural(p.cancelados, 'cancelado'),
  ].filter(Boolean);
  return partes.length ? partes.join(' · ') : 'Nenhum agendamento hoje';
}

const linkAgendamento = (a: DashboardAgendamento) => `/agenda?data=${dataIso(a.inicio)}&agendamento=${a.id}`;

/** Tela inicial: agenda do dia, pacientes, financeiro (se houver), indicadores e o assistente de onboarding. */
export function Dashboard() {
  const navigate = useNavigate();
  const { user, isSecretaria, onboardingPendente, setOnboardingPendente, logout } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [erro, setErro] = useState<ErroDashboard | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const [versao, setVersao] = useState(0);
  const [confirmandoId, setConfirmandoId] = useState<string | null>(null);
  /** Aberto pelo alerta "onboarding-pendente" mesmo sem a flag do login. */
  const [onboardingAberto, setOnboardingAberto] = useState(false);
  const ultimoGet = useRef(0);

  const recarregar = useCallback(() => {
    setAtualizando(true);
    setVersao(v => v + 1);
  }, []);

  useEffect(() => {
    let ativo = true;
    ultimoGet.current = Date.now();
    obterDashboard()
      .then(d => { if (ativo) { setData(d); setErro(null); } })
      .catch(err => { if (ativo) setErro(classificarErro(err)); })
      .finally(() => { if (ativo) setAtualizando(false); });
    return () => { ativo = false; };
  }, [versao]);

  // Atualiza ao voltar para a tela e a cada 5 minutos com a aba ativa.
  useEffect(() => {
    const aoVoltar = () => {
      if (document.visibilityState === 'visible' && Date.now() - ultimoGet.current > INTERVALO_MINIMO_MS) recarregar();
    };
    const timer = setInterval(() => { if (document.visibilityState === 'visible') recarregar(); }, ATUALIZAR_A_CADA_MS);
    window.addEventListener('focus', aoVoltar);
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', aoVoltar);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, [recarregar]);

  const mostrarOnboarding = !isSecretaria && (onboardingPendente || onboardingAberto);

  const rolarAte = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const handleOnboardingFinalizado = () => {
    setOnboardingPendente(false);
    setOnboardingAberto(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    recarregar();
  };

  const handleConfirmar = async (a: DashboardAgendamento) => {
    if (confirmandoId) return;
    setConfirmandoId(a.id);
    try {
      await ApiClient.patch(`/agendamentos/${a.id}/confirmar`);
      toast.success(`Presença de ${a.pacienteNome} confirmada.`);
      recarregar();
    } catch (err) {
      toast.error(errorMessage(err, 'Não foi possível confirmar o agendamento.'));
    } finally {
      setConfirmandoId(null);
    }
  };

  /** Botão de cada alerta, por tipo. Tipo desconhecido: só a mensagem. */
  const acaoAlerta = (alerta: DashboardAlerta): { label: string; onClick: () => void } | null => {
    switch (alerta.tipo) {
      case 'onboarding-pendente':
        if (isSecretaria) return null;
        return { label: 'Abrir assistente', onClick: () => { setOnboardingAberto(true); requestAnimationFrame(() => rolarAte('onboarding')); } };
      case 'trial-expirando':
        return { label: 'Ver assinatura', onClick: () => navigate('/configuracoes') };
      case 'documento-pendente':
        return { label: 'Informar CPF/CNPJ', onClick: () => navigate('/configuracoes') };
      case 'cro-pendente':
        return { label: 'Informar CRO', onClick: () => navigate('/perfil') };
      case 'atendimentos-devendo':
        return data?.financeiro
          ? { label: 'Ver atendimentos', onClick: () => rolarAte('db-devendo') }
          : { label: 'Abrir financeiro', onClick: () => navigate('/financeiro') };
      case 'confirmar-agendamentos-amanha':
        return { label: 'Ver lista', onClick: () => rolarAte('db-confirmar') };
      default:
        return null;
    }
  };

  const primeiroNome = user?.nome?.trim().split(/\s+/)[0] ?? '';
  // Com o assistente na tela, o alerta de onboarding só repetiria o que está logo acima.
  const alertasVisiveis = data ? data.alertas.filter(a => !(mostrarOnboarding && a.tipo === 'onboarding-pendente')) : [];

  return (
    <div className="db-page animate-fade-in">
      {/* 1. Saudação */}
      <header className="db-header">
        <div>
          <h1>{data ? saudacao(data.geradoEm) : 'Olá'}{primeiroNome && `, ${primeiroNome}`}</h1>
          <p className="db-data-hoje">{data ? dataPorExtenso(data.hoje.data) : <span className="db-skel db-skel-inline" />}</p>
        </div>
        <div className="db-header-meta">
          {data?.escopo.tipo === 'profissional' && (
            <span className="db-escopo"><UserRound size={14} /> Exibindo apenas seus dados</span>
          )}
          {data && (
            <button type="button" className="db-refresh" onClick={recarregar} disabled={atualizando} title="Atualizar agora">
              <RefreshCw size={14} className={atualizando ? 'spin-animation' : ''} /> Atualizado às {hora(data.geradoEm)}
            </button>
          )}
        </div>
      </header>

      {mostrarOnboarding && <OnboardingAssistente onFinalizado={handleOnboardingFinalizado} />}

      {/* Erro: sem dados ainda, ocupa o lugar dos blocos; com dados, só um aviso discreto. */}
      {erro && (
        data ? (
          <div className="db-erro-inline" role="alert">
            <AlertCircle size={15} /> Não foi possível atualizar o painel: {erro.mensagem}
            <button type="button" onClick={recarregar}>Tentar novamente</button>
          </div>
        ) : (
          <div className="glass-panel db-erro" role="alert">
            <AlertCircle size={28} />
            <p>{erro.mensagem}</p>
            <div className="db-erro-acoes">
              {erro.tipo === 'sem-clinica' ? (
                <button type="button" className="btn btn-primary" onClick={() => { logout(); navigate('/entrar/admin'); }}>
                  Selecionar clínica
                </button>
              ) : (
                <>
                  {erro.tipo === 'bloqueada' && !isSecretaria && (
                    <button type="button" className="btn btn-secondary" onClick={() => navigate('/configuracoes')}>Ver assinatura</button>
                  )}
                  <button type="button" className="btn btn-primary" onClick={recarregar} disabled={atualizando}>
                    {atualizando ? 'Carregando...' : 'Tentar novamente'}
                  </button>
                </>
              )}
            </div>
          </div>
        )
      )}

      {!data && !erro && <DashboardSkeleton />}

      {data && (
        <>
          {/* Alertas (já vêm ordenados por severidade) */}
          {alertasVisiveis.length > 0 && (
            <ul className="db-alertas">
              {alertasVisiveis.map((alerta, i) => {
                const acao = acaoAlerta(alerta);
                const Icone = alerta.severidade === 'critico' ? AlertCircle : alerta.severidade === 'aviso' ? AlertTriangle : Info;
                return (
                  <li key={`${alerta.tipo}-${i}`} className={`db-alerta sev-${alerta.severidade}`}>
                    <Icone size={16} className="db-alerta-icone" />
                    <span className="db-alerta-msg">{alerta.mensagem}</span>
                    {acao && <button type="button" className="db-alerta-btn" onClick={acao.onClick}>{acao.label}</button>}
                  </li>
                );
              })}
            </ul>
          )}

          {/* 2. KPIs */}
          <div className="db-kpis">
            <div className="glass-panel db-kpi">
              <span className="db-kpi-label"><CalendarCheck size={16} /> Agendamentos hoje</span>
              <strong className="db-kpi-valor">{data.hoje.total}</strong>
              <span className="db-kpi-sub">{resumoStatus(data.hoje.porStatus)}</span>
            </div>
            <div className="glass-panel db-kpi">
              <span className="db-kpi-label"><Users size={16} /> Pacientes</span>
              <strong className="db-kpi-valor">{data.pacientes.total}</strong>
              <span className="db-kpi-sub">
                +{data.pacientes.novosMes} este mês · {data.pacientes.novosMesAnterior} no mês anterior
              </span>
            </div>
            {data.financeiro && (
              <>
                <div className="glass-panel db-kpi">
                  <span className="db-kpi-label"><TrendingUp size={16} /> Recebido no mês</span>
                  <strong className="db-kpi-valor">{moeda(data.financeiro.recebidoMes)}</strong>
                  <Variacao valor={data.financeiro.variacaoPercentual} />
                </div>
                <div className="glass-panel db-kpi">
                  <span className="db-kpi-label"><Wallet size={16} /> A receber em 30 dias</span>
                  <strong className="db-kpi-valor">{moeda(data.financeiro.aReceber30Dias)}</strong>
                </div>
              </>
            )}
          </div>

          <div className="db-grid">
            <div className="db-col db-col-main">
              {/* 3. Agenda de hoje */}
              <Bloco className="db-ordem-3" icone={<CalendarDays size={18} />} titulo="Agenda de hoje"
                acao={<Link to="/agenda" className="db-link">Abrir agenda</Link>}>
                {data.hoje.agendamentos.length === 0 ? (
                  <div className="db-vazio">
                    <p>Nenhum agendamento para hoje</p>
                    <button type="button" className="btn btn-primary db-btn" onClick={() => navigate('/agenda?novo=1')}>
                      <CalendarPlus size={16} /> Novo agendamento
                    </button>
                  </div>
                ) : (
                  <>
                    {data.hoje.proximo && (
                      <div className="db-proximo">
                        <div className="db-proximo-hora">
                          <small>Próximo</small>
                          <strong>{hora(data.hoje.proximo.inicio)}</strong>
                        </div>
                        <div className="db-proximo-info">
                          <strong>{data.hoje.proximo.pacienteNome}</strong>
                          <span>com {data.hoje.proximo.profissionalNome} · até {hora(data.hoje.proximo.fim)}</span>
                          <Contato telefone={data.hoje.proximo.pacienteTelefone} />
                        </div>
                        <button type="button" className="btn btn-primary db-btn" onClick={() => navigate(linkAgendamento(data.hoje.proximo!))}>
                          Ver agendamento
                        </button>
                      </div>
                    )}
                    <ul className="db-lista">
                      {data.hoje.agendamentos.map(a => {
                        const st = statusKey(a.status);
                        const passou = antesDe(a.fim, data.geradoEm);
                        return (
                          <li key={a.id} className={`db-agenda-item ${passou ? 'passou' : ''}`}>
                            <button type="button" className="db-agenda-btn" onClick={() => navigate(linkAgendamento(a))}>
                              <span className="db-agenda-hora">{hora(a.inicio)}–{hora(a.fim)}</span>
                              <span className="db-agenda-quem">
                                <strong>{a.pacienteNome}</strong>
                                <small>{a.profissionalNome}</small>
                              </span>
                              <span className={`ag-pill st-${st}`}>{statusLabel(a.status)}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
              </Bloco>

              {/* 5. Pacientes para retorno */}
              <Bloco className="db-ordem-5" icone={<Clock size={18} />} titulo="Pacientes para retorno"
                acao={data.pacientes.retorno.total > data.pacientes.retorno.pacientes.length && (
                  <Link to="/pacientes" className="db-link">Ver todos ({data.pacientes.retorno.total})</Link>
                )}>
                {data.pacientes.retorno.pacientes.length === 0 ? (
                  <p className="db-vazio-texto">Nenhum paciente aguardando retorno 🎉</p>
                ) : (
                  <>
                    <p className="db-bloco-desc">
                      {plural(data.pacientes.retorno.total, 'paciente')} sem atendimento há mais de {plural(data.pacientes.retorno.mesesSemAtendimento, 'mês', 'meses')}
                    </p>
                    <ul className="db-lista">
                      {data.pacientes.retorno.pacientes.map(p => (
                        <li key={p.pacienteId} className="db-linha">
                          <span className="db-linha-quem">
                            <Link to={`/prontuarios/${p.pacienteId}`}><strong>{p.nome}</strong></Link>
                            <small>Último atendimento há {plural(p.mesesDesdeUltimoAtendimento, 'mês', 'meses')}</small>
                          </span>
                          <Contato telefone={p.telefone} />
                          <button type="button" className="btn btn-secondary db-btn-sm"
                            onClick={() => navigate(`/agenda?novo=1&paciente=${p.pacienteId}`)}>
                            Agendar
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </Bloco>

              {/* 7. Atendimentos em débito do mês atual (só com financeiro) */}
              {data.financeiro && (
                <Bloco id="db-devendo" className="db-ordem-7" icone={<CircleDollarSign size={18} />} titulo="Atendimentos em débito (mês atual)"
                  acao={data.financeiro.devendo.quantidade > data.financeiro.devendo.atendimentos.length && (
                    <Link to="/financeiro" className="db-link">Ver todos ({data.financeiro.devendo.quantidade})</Link>
                  )}>
                  {data.financeiro.devendo.quantidade === 0 ? (
                    <p className="db-vazio-texto">Nenhum atendimento em débito neste mês.</p>
                  ) : (
                    <>
                      <p className="db-bloco-desc"
                        title="Atendimentos deste mês (não cancelados) em que o total pago é menor que o valor do atendimento. Pagamentos pendentes ou cancelados não contam como pagos.">
                        {plural(data.financeiro.devendo.quantidade, 'atendimento em débito', 'atendimentos em débito')} · <strong>{moeda(data.financeiro.devendo.valor)}</strong> em aberto
                      </p>
                      <ul className="db-lista">
                        {data.financeiro.devendo.atendimentos.map(a => (
                          <li key={a.atendimentoId} className="db-linha">
                            <span className="db-linha-quem">
                              <Link to={`/prontuarios/${a.pacienteId}`}><strong>{a.pacienteNome}</strong></Link>
                              <small>{diaMes(a.dataAtendimento)} · {a.descricao} · {a.profissionalNome}</small>
                              <small>
                                {moeda(a.valorPago)} de {moeda(a.valorAtendimento)} ·{' '}
                                <span className="db-devendo">devendo {moeda(a.valorDevido)}</span>
                              </small>
                            </span>
                            <Contato telefone={a.pacienteTelefone} />
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </Bloco>
              )}
            </div>

            <div className="db-col db-col-side">
              {/* 4. Próximos 7 dias + confirmar amanhã */}
              <Bloco className="db-ordem-4" icone={<CalendarDays size={18} />} titulo="Próximos 7 dias">
                <ProximosDiasChart dias={data.proximosDias.dias} onSelecionar={d => navigate(`/agenda?data=${dataIso(d.data)}`)} />
                <div id="db-confirmar" className="db-confirmar">
                  <h3>Confirmar para amanhã</h3>
                  {data.proximosDias.amanhaNaoConfirmados.length === 0 ? (
                    <p className="db-vazio-texto">Nenhum agendamento de amanhã aguardando confirmação.</p>
                  ) : (
                    <ul className="db-lista">
                      {data.proximosDias.amanhaNaoConfirmados.map(a => (
                        <li key={a.id} className="db-linha db-linha-confirmar">
                          <span className="db-linha-quem">
                            <strong>{hora(a.inicio)} · {a.pacienteNome}</strong>
                            <small>{a.profissionalNome}</small>
                          </span>
                          <Contato telefone={a.pacienteTelefone} />
                          <button type="button" className="btn btn-secondary db-btn-sm" onClick={() => handleConfirmar(a)}
                            disabled={!!confirmandoId}>
                            {confirmandoId === a.id ? <Loader2 size={14} className="spin-animation" /> : <Check size={14} />} Confirmar
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Bloco>

              {/* 6. Aniversariantes da semana */}
              <Bloco className="db-ordem-6" icone={<Cake size={18} />} titulo="Aniversariantes da semana">
                {data.pacientes.aniversariantes.length === 0 ? (
                  <p className="db-vazio-texto">Nenhum aniversariante esta semana.</p>
                ) : (
                  <ul className="db-lista">
                    {data.pacientes.aniversariantes.map(a => (
                      <li key={a.pacienteId} className={`db-linha ${a.hoje ? 'db-aniver-hoje' : ''}`}>
                        <span className="db-linha-quem">
                          <strong>{a.nome} {a.hoje && <span className="db-tag-hoje">Hoje!</span>}</strong>
                          <small>{diaMes(a.dataAniversario)} · faz {plural(a.idade, 'ano')}</small>
                        </span>
                        <Contato telefone={a.telefone} />
                      </li>
                    ))}
                  </ul>
                )}
              </Bloco>

              {/* 8. Indicadores */}
              <Bloco className="db-ordem-8" icone={<Activity size={18} />} titulo={`Indicadores (últimos ${data.indicadores.periodoDias} dias)`}>
                <div className="db-indicadores">
                  <div className="db-indicador">
                    <span>Taxa de faltas</span>
                    <strong>{data.indicadores.agendamentosNoPeriodo === 0 ? '—' : percentual(data.indicadores.taxaFaltas)}</strong>
                    <small>{plural(data.indicadores.faltas, 'falta')}</small>
                  </div>
                  <div className="db-indicador">
                    <span>Taxa de cancelamentos</span>
                    <strong>{data.indicadores.agendamentosNoPeriodo === 0 ? '—' : percentual(data.indicadores.taxaCancelamentos)}</strong>
                    <small>{plural(data.indicadores.cancelamentos, 'cancelamento')}</small>
                  </div>
                  <div className="db-indicador">
                    <span>Atendimentos em aberto</span>
                    <strong>{data.indicadores.atendimentosEmAberto}</strong>
                  </div>
                  <Link to="/pacientes" className="db-indicador db-indicador-link">
                    <span>Pacientes sem anamnese</span>
                    <strong>{data.indicadores.pacientesSemAnamnese}</strong>
                    <small>Ver pacientes</small>
                  </Link>
                </div>
              </Bloco>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/** Variação do recebido: null = mês anterior zerado, mostra só o valor. */
function Variacao({ valor }: { valor: number | null }) {
  if (valor == null) return null;
  if (valor === 0) return <span className="db-kpi-sub">{percentual(0)} vs. mês anterior</span>;
  const sobe = valor > 0;
  return (
    <span className={`db-kpi-sub db-variacao ${sobe ? 'sobe' : 'desce'}`}>
      {sobe ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
      {sobe ? '+' : ''}{percentual(valor)} vs. mês anterior
    </span>
  );
}

/** Skeleton por bloco, na mesma estrutura da tela. */
function DashboardSkeleton() {
  return (
    <>
      <div className="db-kpis">
        {[0, 1, 2, 3].map(i => (
          <div key={i} className="glass-panel db-kpi" aria-hidden="true">
            <div className="db-skel db-skel-linha" style={{ width: '60%' }} />
            <div className="db-skel db-skel-valor" />
            <div className="db-skel db-skel-linha" style={{ width: '80%' }} />
          </div>
        ))}
      </div>
      <div className="db-grid" aria-busy="true" aria-label="Carregando o painel">
        <div className="db-col db-col-main">
          <BlocoSkeleton linhas={5} className="db-ordem-3" />
          <BlocoSkeleton linhas={3} className="db-ordem-5" />
        </div>
        <div className="db-col db-col-side">
          <BlocoSkeleton linhas={4} className="db-ordem-4" />
          <BlocoSkeleton linhas={2} className="db-ordem-6" />
        </div>
      </div>
    </>
  );
}
