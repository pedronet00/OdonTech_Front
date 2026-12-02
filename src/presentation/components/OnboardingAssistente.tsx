import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2, UserPlus, CalendarPlus, Check, Loader2, AlertCircle,
  ArrowRight, Rocket, ClipboardList, Stethoscope, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../application/contexts/AuthContext';
import {
  concluirOnboarding, obterOnboarding, salvarDadosClinicaOnboarding, salvarDocumentosOnboarding
} from '../../infrastructure/api/onboardingService';
import { obterClinica, obterConfiguracoesClinica } from '../../infrastructure/api/clinicaService';
import type { OnboardingEtapa, OnboardingStatus } from '../../domain/models/types';
import { ClinicaDadosFields } from './ClinicaDadosFields';
import { CLINICA_DADOS_VAZIO, clinicaParaValues, montarClinicaDados, type ClinicaDadosValues } from '../../utils/clinicaDados';
import { PaymentLinkModal } from './PaymentLinkModal';
import { applyCpfCnpjMask, applyCroMask } from '../../utils/masks';
import { errorMessage } from '../../utils/apiErrors';
import '../pages/Settings.css'; // .spin-animation
import './OnboardingAssistente.css';

/** Etapas resolvidas em telas que já existem: o assistente só leva até elas. */
const ATALHOS: Record<string, { label: string; to: string; icon: typeof Building2 }[]> = {
  'equipe': [
    { label: 'Cadastrar profissional', to: '/profissionais', icon: Stethoscope },
    { label: 'Cadastrar secretária', to: '/profissionais', icon: ClipboardList }
  ],
  'primeiro-paciente': [{ label: 'Cadastrar paciente', to: '/pacientes', icon: UserPlus }],
  'primeiro-agendamento': [{ label: 'Criar agendamento', to: '/agenda', icon: CalendarPlus }]
};

function ordenar(etapas: OnboardingEtapa[]) {
  return [...etapas].sort((a, b) => a.ordem - b.ordem);
}

/** Próxima etapa pendente depois da atual (ou a primeira pendente), ou null se todas concluídas. */
function proximaPendente(status: OnboardingStatus, atual?: string): string | null {
  const etapas = ordenar(status.etapas);
  const idx = atual ? etapas.findIndex(e => e.chave === atual) : -1;
  const depois = etapas.slice(idx + 1).find(e => !e.concluida);
  return (depois ?? etapas.find(e => !e.concluida))?.chave ?? null;
}

/** Rótulos curtos dos chips; o título completo da API fica no tooltip. */
const ROTULO_CURTO: Record<string, string> = {
  'dados-clinica': 'Dados da clínica',
  'documentos': 'Documentos',
  'equipe': 'Equipe',
  'primeiro-paciente': 'Primeiro paciente',
  'primeiro-agendamento': 'Primeiro agendamento'
};

function textoTrial(dias: number | null): string | null {
  if (dias == null) return null;
  if (dias <= 0) return 'Teste termina hoje';
  return `${dias} ${dias === 1 ? 'dia' : 'dias'} de teste`;
}

/**
 * Assistente de configuração inicial, exibido no topo do Dashboard enquanto onboardingPendente = true.
 * O status (etapas concluídas, pendências) é calculado pelo back a partir dos dados da clínica.
 */
interface OnboardingAssistenteProps {
  /** Chamado depois de concluir ou pular (POST /onboarding/concluir). */
  onFinalizado: () => void;
}

export function OnboardingAssistente({ onFinalizado }: OnboardingAssistenteProps) {
  const navigate = useNavigate();
  const { user, isSecretaria, setOnboardingPendente, refreshSession, updateUser } = useAuth();
  const [status, setStatus] = useState<OnboardingStatus | null>(null);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [etapaAtiva, setEtapaAtiva] = useState<string | null>(null);
  const [concluindo, setConcluindo] = useState(false);
  const [paymentLink, setPaymentLink] = useState<string | null>(null);

  // Etapa 1: dados + configuração
  const [dados, setDados] = useState<ClinicaDadosValues>(CLINICA_DADOS_VAZIO);
  const [soSeusAtendimentos, setSoSeusAtendimentos] = useState(false);
  const [carregandoDados, setCarregandoDados] = useState(true);
  const [salvandoDados, setSalvandoDados] = useState(false);
  const [erroDados, setErroDados] = useState<string | null>(null);

  // Etapa 2: documentos
  const [documento, setDocumento] = useState('');
  const [cro, setCro] = useState(() => applyCroMask(user?.cro ?? ''));
  const [salvandoDoc, setSalvandoDoc] = useState(false);
  const [erroDoc, setErroDoc] = useState<string | null>(null);

  const [tentativa, setTentativa] = useState(0);
  const carregarStatus = () => { setErroCarga(null); setTentativa(t => t + 1); };

  useEffect(() => {
    if (isSecretaria) return;
    let ativo = true;
    obterOnboarding()
      .then(s => {
        if (!ativo) return;
        setStatus(s);
      })
      .catch(err => { if (ativo) setErroCarga(errorMessage(err, 'Não foi possível carregar o assistente.')); });
    return () => { ativo = false; };
  }, [isSecretaria, tentativa]);

  // Preenche os formulários com o que a clínica já tem.
  useEffect(() => {
    if (isSecretaria || !user?.clinica_id) return;
    let ativo = true;
    Promise.allSettled([obterClinica(user.clinica_id), obterConfiguracoesClinica(user.clinica_id)])
      .then(([clinica, configs]) => {
        if (!ativo) return;
        if (clinica.status === 'fulfilled') {
          setDados(clinicaParaValues(clinica.value));
          setDocumento(applyCpfCnpjMask(clinica.value.cnpj ?? ''));
        } else {
          setDados(d => ({ ...d, nome: user.clinica_nome ?? '' }));
        }
        if (configs.status === 'fulfilled') setSoSeusAtendimentos(configs.value.profissionaisSoPodemVerSeusAtendimentos);
      })
      .finally(() => { if (ativo) setCarregandoDados(false); });
    return () => { ativo = false; };
  }, [isSecretaria, user?.clinica_id, user?.clinica_nome]);

  const etapas = useMemo(() => (status ? ordenar(status.etapas) : []), [status]);
  const etapa = etapas.find(e => e.chave === etapaAtiva) ?? null;

  // O documento só pode ser informado pelo profissional.
  if (isSecretaria) return null;

  /** Depois de salvar, segue para a próxima etapa obrigatória pendente; se não houver, recolhe. */
  const avancar = (novo: OnboardingStatus, atual: string) => {
    setStatus(novo);
    const proxima = proximaPendente(novo, atual);
    const obrigatoria = novo.etapas.find(e => e.chave === proxima)?.obrigatoria;
    setEtapaAtiva(proxima && obrigatoria ? proxima : null);
  };

  const handleSalvarDados = async (e: React.FormEvent) => {
    e.preventDefault();
    if (salvandoDados) return;
    const r = montarClinicaDados(dados);
    if (!r.ok) { setErroDados(r.erro); return; }

    setSalvandoDados(true);
    setErroDados(null);
    try {
      const novo = await salvarDadosClinicaOnboarding({ ...r.data, profissionaisSoPodemVerSeusAtendimentos: soSeusAtendimentos });
      toast.success('Dados da clínica salvos.');
      avancar(novo, 'dados-clinica');
    } catch (err) {
      setErroDados(errorMessage(err, 'Não foi possível salvar os dados da clínica.'));
    } finally {
      setSalvandoDados(false);
    }
  };

  const handleSalvarDocumentos = async (e: React.FormEvent) => {
    e.preventDefault();
    if (salvandoDoc) return;
    const digitos = documento.replace(/\D/g, '');
    if (digitos.length !== 11 && digitos.length !== 14) {
      setErroDoc('Informe um CPF (11 dígitos) ou CNPJ (14 dígitos).');
      return;
    }
    if (!cro.trim()) {
      setErroDoc('Informe o seu CRO.');
      return;
    }

    setSalvandoDoc(true);
    setErroDoc(null);
    try {
      const resp = await salvarDocumentosOnboarding({ documento, cro: cro.trim() });
      updateUser({ cro: cro.trim() });
      // O CRO fica no token: renova para as outras telas enxergarem o valor novo.
      refreshSession();
      if (resp.paymentLink) setPaymentLink(resp.paymentLink);
      toast.success('Documentos salvos.');
      const novo = Array.isArray(resp.etapas) ? (resp as OnboardingStatus) : await obterOnboarding();
      avancar(novo, 'documentos');
    } catch (err) {
      setErroDoc(errorMessage(err, 'Não foi possível salvar os documentos.'));
    } finally {
      setSalvandoDoc(false);
    }
  };

  const handleConcluir = async (pular: boolean) => {
    if (concluindo) return;
    setConcluindo(true);
    try {
      await concluirOnboarding();
      setOnboardingPendente(false);
      toast.success(pular ? 'Tudo bem! Você pode completar os dados da clínica depois, em Configurações.' : 'Tudo pronto! Bom trabalho.');
      onFinalizado();
    } catch (err) {
      toast.error(errorMessage(err, 'Não foi possível concluir o assistente.'));
    } finally {
      setConcluindo(false);
    }
  };

  if (erroCarga) {
    return (
      <div id="onboarding" className="onb-assistente onb-linha-estado" role="alert">
        <AlertCircle size={16} style={{ color: 'var(--danger)' }} /> {erroCarga}
        <button type="button" className="onb-link" onClick={carregarStatus}>Tentar novamente</button>
      </div>
    );
  }

  if (!status) {
    return (
      <div id="onboarding" className="onb-assistente onb-linha-estado" aria-busy="true">
        <Loader2 size={16} className="spin-animation" /> Carregando a configuração inicial...
      </div>
    );
  }

  const trial = textoTrial(status.diasRestantesTrial);
  const alternar = (chave: string) => setEtapaAtiva(atual => (atual === chave ? null : chave));
  const subtitulo = [`${status.etapasConcluidas} de ${status.totalEtapas} etapas concluídas`, trial].filter(Boolean).join(' · ');

  return (
    <section id="onboarding" className="glass-panel onb-assistente animate-fade-in" aria-labelledby="onb-titulo">
      <div className="onb-topo">
        <span className="onb-topo-icone" aria-hidden="true"><Rocket size={18} /></span>
        <div className="onb-topo-texto">
          <h2 id="onb-titulo">Configure sua clínica</h2>
          <p>{subtitulo}</p>
        </div>
        <div className="onb-topo-acoes">
          <button type="button" className="onb-link" onClick={() => handleConcluir(true)} disabled={concluindo}>
            Pular por enquanto
          </button>
          <button
            type="button"
            className={`btn ${status.obrigatoriasConcluidas ? 'btn-primary' : 'btn-secondary'} onb-btn-sm`}
            onClick={() => handleConcluir(false)}
            disabled={concluindo || !status.obrigatoriasConcluidas}
            title={status.obrigatoriasConcluidas ? undefined : 'Conclua as etapas obrigatórias para finalizar'}
          >
            {concluindo ? <Loader2 size={14} className="spin-animation" /> : <Check size={14} />} Concluir
          </button>
        </div>
      </div>

      <ol className="onb-steps" aria-label="Etapas">
        {etapas.map((e, i) => {
          const aberta = e.chave === etapaAtiva;
          const situacao = e.concluida ? 'Concluída' : e.obrigatoria ? 'Obrigatória' : 'Opcional';
          return (
            <li key={e.chave} className={`onb-step ${e.concluida ? 'concluida' : ''} ${aberta ? 'aberta' : ''}`}>
              <button
                type="button"
                className="onb-step-btn"
                onClick={() => alternar(e.chave)}
                aria-expanded={aberta}
                aria-controls="onb-etapa"
                title={e.titulo}
              >
                <span className="onb-step-marca">{e.concluida ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
                <span className="onb-step-texto">
                  <span className="onb-step-nome">{ROTULO_CURTO[e.chave] ?? e.titulo}</span>
                  <span className={`onb-step-situacao ${!e.concluida && e.obrigatoria ? 'obrigatoria' : ''}`}>{situacao}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {etapa && (
        <div id="onb-etapa" className="onb-etapa">
          <div className="onb-etapa-head">
            <p className="onb-etapa-desc">{etapa.descricao}</p>
            <button type="button" className="onb-fechar" onClick={() => setEtapaAtiva(null)} aria-label="Fechar etapa">
              <X size={16} />
            </button>
          </div>
          {!etapa.concluida && etapa.pendencias.length > 0 && (
            <ul className="onb-pendencias">
              {etapa.pendencias.map(p => <li key={p}>{p}</li>)}
            </ul>
          )}

          {etapa.chave === 'dados-clinica' && (
            carregandoDados ? (
              <p className="onb-muted"><Loader2 size={14} className="spin-animation" /> Carregando dados da clínica...</p>
            ) : (
              <form onSubmit={handleSalvarDados} noValidate className="onb-form">
                <ClinicaDadosFields values={dados} onChange={v => { setDados(v); setErroDados(null); }} disabled={salvandoDados} />
                <label className="onb-check">
                  <input type="checkbox" checked={soSeusAtendimentos}
                    onChange={e => setSoSeusAtendimentos(e.target.checked)} disabled={salvandoDados} />
                  Cada profissional só vê no prontuário os atendimentos que ele mesmo realizou
                </label>
                <div className="onb-form-acoes">
                  {erroDados && <p className="onb-erro" role="alert">{erroDados}</p>}
                  <button type="submit" className="btn btn-primary onb-btn-sm" disabled={salvandoDados}>
                    {salvandoDados ? <><Loader2 size={14} className="spin-animation" /> Salvando...</> : <>Salvar <ArrowRight size={14} /></>}
                  </button>
                </div>
              </form>
            )
          )}

          {etapa.chave === 'documentos' && (
            <form onSubmit={handleSalvarDocumentos} noValidate className="onb-form onb-form-linha">
              <div className="form-group">
                <label className="input-label" htmlFor="onb-doc">CPF ou CNPJ da clínica *</label>
                <input id="onb-doc" className="input-field" inputMode="numeric" maxLength={18}
                  placeholder="000.000.000-00" value={documento}
                  onChange={e => { setDocumento(applyCpfCnpjMask(e.target.value)); setErroDoc(null); }}
                  disabled={salvandoDoc} />
              </div>
              <div className="form-group">
                <label className="input-label" htmlFor="onb-cro">Seu CRO *</label>
                <input id="onb-cro" className="input-field" placeholder="Ex: SP-12345" value={cro}
                  onChange={e => { setCro(applyCroMask(e.target.value)); setErroDoc(null); }}
                  disabled={salvandoDoc} />
              </div>
              <button type="submit" className="btn btn-primary onb-btn-sm" disabled={salvandoDoc}>
                {salvandoDoc ? <><Loader2 size={14} className="spin-animation" /> Salvando...</> : <>Salvar <ArrowRight size={14} /></>}
              </button>
              {erroDoc && <p className="onb-erro" role="alert">{erroDoc}</p>}
            </form>
          )}

          {ATALHOS[etapa.chave] && (
            <div className="onb-atalhos">
              {ATALHOS[etapa.chave].map(a => (
                <button key={a.label} type="button" className="btn btn-secondary onb-btn-sm" onClick={() => navigate(a.to)}>
                  <a.icon size={14} /> {a.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {paymentLink && (
        <PaymentLinkModal
          paymentLink={paymentLink}
          description="O período de teste já terminou e a cobrança da assinatura foi gerada. Realize o pagamento para manter o acesso."
          hint=""
          onClose={() => setPaymentLink(null)}
        />
      )}
    </section>
  );
}
