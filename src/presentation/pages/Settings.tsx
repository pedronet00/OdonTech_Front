import { useState, useEffect, useCallback } from 'react';
import { Sliders, Shield, FileEdit, EyeOff, Save, CreditCard, CalendarClock, CalendarX, Crown, Loader2, Repeat, Ban, FileText, AlertTriangle, Users, Hourglass } from 'lucide-react';
import { useAuth } from '../../application/contexts/AuthContext';
import ApiClient from '../../infrastructure/api/apiClient';
import { alterarPeriodicidade, cancelarAssinatura, obterMinhaAssinatura } from '../../infrastructure/api/assinaturaService';
import {
  Periodicidade, PERIODICIDADE_LABEL, parsePeriodicidade,
  type Assinatura, type DocumentoCobrancaResponse, type Plano, type StatusAssinatura
} from '../../domain/models/types';
import { PeriodicidadeSelector } from '../components/PeriodicidadeSelector';
import { DocumentoCobrancaForm } from '../components/DocumentoCobrancaForm';
import { PaymentLinkModal } from '../components/PaymentLinkModal';
import { ClinicaDadosSection } from '../components/ClinicaDadosSection';
import { descricaoCiclo, formatBRL, formatDateBR, sufixoCiclo } from '../../utils/formatters';
import { errorMessage as mensagemErro } from '../../utils/apiErrors';
import { applyCpfCnpjMask } from '../../utils/masks';
import { confirmAction } from '../../utils/alerts';
import toast from 'react-hot-toast';
import './Settings.css';

interface ClinicaConfiguracoes {
  clinicaId: string;
  nomeClinica: string;
  permiteAlterarAtendimentosConcluidos: boolean;
  profissionaisSoPodemVerSeusAtendimentos: boolean;
}

function getStatusLabel(status: string): { label: string; className: string } {
  const map: Record<string, { label: string; className: string }> = {
    'Ativa': { label: 'Ativa', className: 'assinatura-badge-ativa' },
    'TrialAtivo': { label: 'Trial Ativo', className: 'assinatura-badge-trial' },
    'Inadimplente': { label: 'Inadimplente', className: 'assinatura-badge-inadimplente' },
    'Cancelada': { label: 'Cancelada', className: 'assinatura-badge-cancelada' },
    'Expirada': { label: 'Expirada', className: 'assinatura-badge-cancelada' },
    'IsentaPermanente': { label: 'Isenta', className: 'assinatura-badge-ativa' },
  };
  return map[status] || { label: status, className: 'assinatura-badge-default' };
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  try {
    const date = new Date(dateStr);
    // As datas da assinatura vêm como meia-noite UTC; em UTC não aparece o dia anterior.
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' });
  } catch {
    return dateStr;
  }
}

/** Status em que a clínica ainda pode cancelar. Cancelada e IsentaPermanente não mostram o botão. */
const STATUS_CANCELAVEIS: StatusAssinatura[] = ['Ativa', 'TrialAtivo', 'Inadimplente'];

/** Dias de calendário entre hoje e a data (meia-noite UTC). Negativo se já passou. */
function diasAte(dateStr: string): number {
  const fim = new Date(dateStr);
  const hoje = new Date();
  const fimDia = Date.UTC(fim.getUTCFullYear(), fim.getUTCMonth(), fim.getUTCDate());
  const hojeDia = Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  return Math.round((fimDia - hojeDia) / 86_400_000);
}

/** "Seu teste termina em 7 dias (08/12/2026)". */
function descreverFimTrial(trialExpiraEm: string): string {
  const data = formatDateBR(trialExpiraEm);
  const dias = diasAte(trialExpiraEm);
  if (dias < 0) return `Seu teste terminou em ${data}`;
  if (dias === 0) return `Seu teste termina hoje (${data})`;
  return `Seu teste termina em ${dias} ${dias === 1 ? 'dia' : 'dias'} (${data})`;
}

/** "Depois disso, será cobrado R$ 1.078,80 por ano". */
function descreverCobrancaAposTrial(assinatura: Assinatura): string | null {
  if (assinatura.valorCobranca == null) return null;
  const meses = parsePeriodicidade(assinatura.periodicidade);
  const ciclo = meses ? ` ${descricaoCiclo(meses)}` : '';
  return `Depois disso, será cobrado ${formatBRL(assinatura.valorCobranca)}${ciclo}.`;
}

/** "Anual — R$ 89,90/mês, cobrado R$ 1.078,80/ano". Sem valores, mostra só o rótulo. */
function descreverPeriodicidade(assinatura: Assinatura): string | null {
  const meses = parsePeriodicidade(assinatura.periodicidade);
  if (!meses) return null;
  let texto = PERIODICIDADE_LABEL[meses];
  if (assinatura.precoPorMes != null) {
    texto += ` — ${formatBRL(assinatura.precoPorMes)}/mês`;
    if (meses !== Periodicidade.Mensal && assinatura.valorCobranca != null) {
      texto += `, cobrado ${formatBRL(assinatura.valorCobranca)}${sufixoCiclo(meses)}`;
    }
  }
  return texto;
}

export function Settings() {
  const { user, isSecretaria } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [configs, setConfigs] = useState<ClinicaConfiguracoes | null>(null);
  const [assinatura, setAssinatura] = useState<Assinatura | null>(null);
  const [assinaturaLoading, setAssinaturaLoading] = useState(true);

  // Troca de periodicidade (só durante o trial)
  const [editandoPeriodicidade, setEditandoPeriodicidade] = useState(false);
  const [plano, setPlano] = useState<Plano | null>(null);
  const [novaPeriodicidade, setNovaPeriodicidade] = useState<Periodicidade>(Periodicidade.Anual);
  const [salvandoPeriodicidade, setSalvandoPeriodicidade] = useState(false);
  const [cancelando, setCancelando] = useState(false);

  // Documento de cobrança (CPF/CNPJ)
  const [editandoDocumento, setEditandoDocumento] = useState(false);
  const [paymentLink, setPaymentLink] = useState<string | null>(null);

  const loadAssinatura = useCallback(async () => {
    try {
      setAssinatura(await obterMinhaAssinatura());
    } catch (err) {
      console.error('Erro ao carregar assinatura:', err);
    } finally {
      setAssinaturaLoading(false);
    }
  }, []);

  useEffect(() => {
    async function loadConfigs() {
      if (!user?.clinica_id) return;
      try {
        setLoading(true);
        const data = await ApiClient.get<ClinicaConfiguracoes>(`/clinicas/configuracoes/${user.clinica_id}`);
        setConfigs(data);
      } catch (err: any) {
        toast.error(err.message || 'Erro ao carregar configurações da clínica.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadConfigs();
    obterMinhaAssinatura()
      .then(setAssinatura)
      .catch(err => console.error('Erro ao carregar assinatura:', err))
      .finally(() => setAssinaturaLoading(false));
  }, [user?.clinica_id]);

  const handleAbrirTrocaPeriodicidade = async () => {
    if (!assinatura) return;
    setNovaPeriodicidade(parsePeriodicidade(assinatura.periodicidade) ?? Periodicidade.Mensal);
    setEditandoPeriodicidade(true);
    if (plano) return;
    try {
      const planos = await ApiClient.get<Plano[]>('/Planos');
      if (planos?.[0]?.precos?.length) {
        setPlano(planos[0]);
      } else {
        toast.error('Não foi possível carregar os preços do plano.');
        setEditandoPeriodicidade(false);
      }
    } catch (err) {
      toast.error(mensagemErro(err, 'Erro ao carregar os preços do plano.'));
      setEditandoPeriodicidade(false);
    }
  };

  const handleSalvarPeriodicidade = async () => {
    try {
      setSalvandoPeriodicidade(true);
      await alterarPeriodicidade(novaPeriodicidade);
      toast.success(`Periodicidade alterada para ${PERIODICIDADE_LABEL[novaPeriodicidade]}.`);
      setEditandoPeriodicidade(false);
      await loadAssinatura();
    } catch (err) {
      // Fora do trial a API responde 400 com a mensagem em errors[0].message.
      toast.error(mensagemErro(err, 'Erro ao alterar a periodicidade.'));
    } finally {
      setSalvandoPeriodicidade(false);
    }
  };

  const handleCancelarAssinatura = async () => {
    if (!assinatura) return;
    const mantemAcesso = assinatura.status === 'Ativa';
    const confirmado = await confirmAction({
      title: 'Cancelar assinatura?',
      text: mantemAcesso
        ? 'Sua assinatura não será renovada. Você mantém o acesso até o fim do período já pago.'
        : 'O acesso ao sistema será encerrado imediatamente.',
      confirmText: 'Sim, cancelar',
      cancelText: 'Manter assinatura',
      danger: true,
    });
    if (!confirmado) return;

    try {
      setCancelando(true);
      await cancelarAssinatura();
      toast.success('Assinatura cancelada.');
      setEditandoPeriodicidade(false);
      await loadAssinatura();
    } catch (err) {
      toast.error(mensagemErro(err, 'Erro ao cancelar a assinatura.'));
    } finally {
      setCancelando(false);
    }
  };

  const handleDocumentoSalvo = async (response: DocumentoCobrancaResponse) => {
    toast.success('Documento salvo.');
    setEditandoDocumento(false);
    // Preenchido quando o trial já tinha acabado e a cobrança foi criada agora.
    if (response.paymentLink) setPaymentLink(response.paymentLink);
    await loadAssinatura();
  };

  const handleToggleAlterarAtendimentos = () => {
    if (!configs) return;
    setConfigs({
      ...configs,
      permiteAlterarAtendimentosConcluidos: !configs.permiteAlterarAtendimentosConcluidos
    });
  };

  const handleToggleVerSeusAtendimentos = () => {
    if (!configs) return;
    setConfigs({
      ...configs,
      profissionaisSoPodemVerSeusAtendimentos: !configs.profissionaisSoPodemVerSeusAtendimentos
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configs || !user?.clinica_id) return;

    try {
      setIsSaving(true);
      const payload = {
        clinicaId: user.clinica_id,
        permiteAlterarAtendimentosConcluidos: configs.permiteAlterarAtendimentosConcluidos,
        profissionaisSoPodemVerSeusAtendimentos: configs.profissionaisSoPodemVerSeusAtendimentos
      };

      await ApiClient.put('/clinicas/configuracoes', payload);
      toast.success('Configurações atualizadas com sucesso!');
    } catch (err: any) {
      toast.error(err.message || 'Erro ao salvar configurações.');
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="glass-panel animate-fade-in" style={{ padding: '48px', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-muted)' }}>Carregando configurações...</p>
      </div>
    );
  }

  if (!configs) {
    return (
      <div className="glass-panel animate-fade-in" style={{ padding: '48px', textAlign: 'center', color: 'var(--danger)' }}>
        <p>Não foi possível carregar as configurações.</p>
      </div>
    );
  }

  const statusInfo = assinatura ? getStatusLabel(assinatura.status) : null;
  const periodicidadeTexto = assinatura ? descreverPeriodicidade(assinatura) : null;
  const emTrial = assinatura?.status === 'TrialAtivo';
  const cancelada = assinatura?.status === 'Cancelada';
  const podeTrocarPeriodicidade = emTrial;
  const podeCancelar = !!assinatura && STATUS_CANCELAVEIS.includes(assinatura.status);

  return (
    <div className="animate-fade-in settings-page-container">
      <div className="flex-row justify-between items-center" style={{ marginBottom: '32px', gap: '16px' }}>
        <div>
          <h1 className="flex-row items-center gap-2" style={{ fontSize: '1.75rem', marginBottom: '8px', margin: 0, fontWeight: 700 }}>
            <Sliders size={28} style={{ color: 'var(--primary)' }} /> Configurações
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
            Gerencie as regras de negócio e preferências da clínica: <strong>{configs.nomeClinica}</strong>
          </p>
        </div>
      </div>

      {/* Subscription Section */}
      <div className="glass-panel assinatura-card" style={{ padding: '28px 32px', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '16px' }}>
          <CreditCard size={20} style={{ color: 'var(--primary)' }} /> Assinatura
        </h2>

        {assinaturaLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-muted)', padding: '12px 0' }}>
            <Loader2 size={18} className="spin-animation" />
            Carregando dados da assinatura...
          </div>
        ) : assinatura ? (
          <>
          {assinatura.documentoPendente && (
            <div className="assinatura-callout assinatura-callout-warning" role="alert">
              <div className="assinatura-callout-title">
                <AlertTriangle size={18} /> Informe o CPF ou CNPJ da clínica para continuar usando o sistema após o teste
              </div>
              {isSecretaria ? (
                <p className="assinatura-callout-text">Somente o profissional responsável pode informar o documento.</p>
              ) : (
                <DocumentoCobrancaForm onSaved={handleDocumentoSalvo} />
              )}
            </div>
          )}

          {emTrial && assinatura.trialExpiraEm && (
            <div className="assinatura-callout assinatura-callout-info">
              <div className="assinatura-callout-title">
                <Hourglass size={18} /> {descreverFimTrial(assinatura.trialExpiraEm)}
              </div>
              {descreverCobrancaAposTrial(assinatura) && (
                <p className="assinatura-callout-text">{descreverCobrancaAposTrial(assinatura)}</p>
              )}
            </div>
          )}

          <div className="assinatura-grid">
            <div className="assinatura-info-item">
              <div className="assinatura-info-icon">
                <Crown size={20} />
              </div>
              <div>
                <span className="assinatura-info-label">Plano</span>
                <span className="assinatura-info-value">{assinatura.planoNome}</span>
              </div>
            </div>

            <div className="assinatura-info-item">
              <div className="assinatura-info-icon">
                <Shield size={20} />
              </div>
              <div>
                <span className="assinatura-info-label">Status</span>
                <span className={`assinatura-badge ${statusInfo?.className}`}>
                  {statusInfo?.label}
                </span>
              </div>
            </div>

            {periodicidadeTexto && (
              <div className="assinatura-info-item">
                <div className="assinatura-info-icon">
                  <Repeat size={20} />
                </div>
                <div>
                  <span className="assinatura-info-label">Periodicidade</span>
                  <span className="assinatura-info-value">{periodicidadeTexto}</span>
                </div>
              </div>
            )}

            {assinatura.profissionaisInclusos != null && (
              <div className="assinatura-info-item">
                <div className="assinatura-info-icon">
                  <Users size={20} />
                </div>
                <div>
                  <span className="assinatura-info-label">Profissionais</span>
                  <span className="assinatura-info-value">
                    {assinatura.profissionaisAtivos} de {assinatura.profissionaisInclusos} profissionais inclusos
                  </span>
                  {assinatura.profissionaisExtras > 0 && (
                    <span className="assinatura-info-sub">
                      +{assinatura.profissionaisExtras} {assinatura.profissionaisExtras === 1 ? 'profissional adicional' : 'profissionais adicionais'}:{' '}
                      {formatBRL(assinatura.valorMensalProfissionaisExtras)}/mês (cobrados mensalmente, à parte)
                    </span>
                  )}
                </div>
              </div>
            )}

            {!assinatura.documentoPendente && (
              <div className="assinatura-info-item">
                <div className="assinatura-info-icon">
                  <FileText size={20} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span className="assinatura-info-label">CPF/CNPJ de cobrança</span>
                  <span className="assinatura-info-value">
                    {assinatura.documento ? applyCpfCnpjMask(assinatura.documento) : '—'}
                  </span>
                </div>
                {!isSecretaria && !editandoDocumento && (
                  <button type="button" className="assinatura-link-btn" onClick={() => setEditandoDocumento(true)}>
                    Alterar
                  </button>
                )}
              </div>
            )}

            {assinatura.trialExpiraEm && !cancelada && !emTrial && (
              <div className="assinatura-info-item">
                <div className="assinatura-info-icon">
                  <CalendarClock size={20} />
                </div>
                <div>
                  <span className="assinatura-info-label">Trial expira em</span>
                  <span className="assinatura-info-value">{formatDate(assinatura.trialExpiraEm)}</span>
                </div>
              </div>
            )}

            {assinatura.proximaCobranca && (
              <div className="assinatura-info-item">
                <div className="assinatura-info-icon">
                  <CalendarClock size={20} />
                </div>
                <div>
                  <span className="assinatura-info-label">Próxima cobrança</span>
                  <span className="assinatura-info-value">{formatDate(assinatura.proximaCobranca)}</span>
                </div>
              </div>
            )}

            {cancelada && (
              <div className="assinatura-info-item">
                <div className="assinatura-info-icon assinatura-info-icon-danger">
                  <CalendarX size={20} />
                </div>
                <div>
                  <span className="assinatura-info-label">Acesso</span>
                  <span className="assinatura-info-value">
                    {assinatura.acessoAte ? `Acesso até ${formatDateBR(assinatura.acessoAte)}` : 'Acesso encerrado'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {editandoDocumento && !assinatura.documentoPendente && (
            <div className="assinatura-periodicidade-editor">
              <DocumentoCobrancaForm
                initialValue={assinatura.documento}
                onSaved={handleDocumentoSalvo}
                onCancel={() => setEditandoDocumento(false)}
              />
            </div>
          )}

          {editandoPeriodicidade && (
            <div className="assinatura-periodicidade-editor">
              {plano ? (
                <>
                  <PeriodicidadeSelector
                    precos={plano.precos}
                    value={novaPeriodicidade}
                    onChange={setNovaPeriodicidade}
                    disabled={salvandoPeriodicidade}
                  />
                  <div className="assinatura-actions">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setEditandoPeriodicidade(false)}
                      disabled={salvandoPeriodicidade}
                    >
                      Voltar
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleSalvarPeriodicidade}
                      disabled={salvandoPeriodicidade || novaPeriodicidade === parsePeriodicidade(assinatura.periodicidade)}
                    >
                      {salvandoPeriodicidade ? 'Salvando...' : 'Confirmar periodicidade'}
                    </button>
                  </div>
                </>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-muted)' }}>
                  <Loader2 size={18} className="spin-animation" />
                  Carregando preços...
                </div>
              )}
            </div>
          )}

          {!isSecretaria && (podeTrocarPeriodicidade || podeCancelar) && !editandoPeriodicidade && (
            <div className="assinatura-actions">
              {podeCancelar && (
                <button
                  type="button"
                  className="btn btn-secondary assinatura-btn-cancelar"
                  onClick={handleCancelarAssinatura}
                  disabled={cancelando}
                >
                  <Ban size={16} /> {cancelando ? 'Cancelando...' : 'Cancelar assinatura'}
                </button>
              )}
              {podeTrocarPeriodicidade && (
                <button type="button" className="btn btn-primary" onClick={handleAbrirTrocaPeriodicidade}>
                  <Repeat size={16} /> Alterar periodicidade
                </button>
              )}
            </div>
          )}
          </>
        ) : (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Não foi possível carregar os dados da assinatura.
          </p>
        )}
      </div>

      {!isSecretaria && <ClinicaDadosSection />}

      {/* Existing Settings Form */}
      <form onSubmit={handleSave} className="glass-panel settings-form" style={{ padding: '32px' }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '28px', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '16px' }}>
          <Shield size={20} style={{ color: 'var(--primary)' }} /> Preferências do Sistema
        </h2>

        <div className="settings-list">
          
          {/* Configuração 1 */}
          <div className="setting-item-row">
            <div style={{ display: 'flex', gap: '16px', flex: 1 }}>
              <div className="setting-icon-container">
                <FileEdit size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 600, margin: '0 0 6px 0', color: 'var(--text-main)' }}>Alteração de Atendimentos Concluídos</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0, lineHeight: '1.5' }}>
                  Permite que profissionais de saúde editem ou excluam atendimentos que já foram finalizados (status "Concluído" ou "Cancelado"). Se desativado, esses registros serão bloqueados.
                </p>
              </div>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={configs.permiteAlterarAtendimentosConcluidos}
                onChange={handleToggleAlterarAtendimentos}
                disabled={isSecretaria}
              />
              <span className="slider"></span>
            </label>
          </div>

          {/* Configuração 2 */}
          <div className="setting-item-row">
            <div style={{ display: 'flex', gap: '16px', flex: 1 }}>
              <div className="setting-icon-container">
                <EyeOff size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 600, margin: '0 0 6px 0', color: 'var(--text-main)' }}>Privacidade de Atendimentos</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0, lineHeight: '1.5' }}>
                  Restringe a visibilidade dos atendimentos no prontuário do paciente. Se ativado, cada profissional só poderá ver os atendimentos realizados por ele mesmo.
                </p>
              </div>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={configs.profissionaisSoPodemVerSeusAtendimentos}
                onChange={handleToggleVerSeusAtendimentos}
                disabled={isSecretaria}
              />
              <span className="slider"></span>
            </label>
          </div>

        </div>

        {isSecretaria ? (
          <p style={{ marginTop: '32px', borderTop: '1px solid var(--border-subtle)', paddingTop: '24px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Somente o profissional responsável pode alterar estas preferências.
          </p>
        ) : (
          <div className="flex-row justify-end" style={{ marginTop: '32px', borderTop: '1px solid var(--border-subtle)', paddingTop: '24px' }}>
            <button type="submit" className="btn btn-primary" disabled={isSaving} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Save size={18} /> {isSaving ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        )}
      </form>

      {paymentLink && (
        <PaymentLinkModal
          paymentLink={paymentLink}
          description="O período de teste já terminou e a cobrança da assinatura foi gerada. Realize o pagamento para manter o acesso."
          hint=""
          onClose={() => setPaymentLink(null)}
        />
      )}
    </div>
  );
}

