import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Building2, User, CreditCard, ArrowRight, ArrowLeft,
  CheckCircle2, AlertCircle, Eye, EyeOff,
  Loader2, Shield, CalendarCheck, BarChart3
} from 'lucide-react';
import toast from 'react-hot-toast';
import { API_BASE_URL } from '../../infrastructure/config/api';
import { applyPhoneMask } from '../../utils/masks';
import { Periodicidade, parsePeriodicidade, type Plano } from '../../domain/models/types';
import { PeriodicidadeSelector } from '../components/PeriodicidadeSelector';
import { RegistroSucesso } from './RegistroSucesso';
import './RegistroClinica.css';

function getPasswordStrength(password: string): { level: number; label: string; key: string } {
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 2) return { level: score, label: 'Fraca', key: 'weak' };
  if (score <= 3) return { level: score, label: 'Média', key: 'medium' };
  return { level: score, label: 'Forte', key: 'strong' };
}

export function RegistroClinica() {
  const [searchParams] = useSearchParams();

  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Plano único; o cliente escolhe só a periodicidade. Links externos podem
  // pré-selecionar com ?periodicidade=1|6|12 (padrão: Anual).
  const [plano, setPlano] = useState<Plano | null>(null);
  const [planosLoading, setPlanosLoading] = useState(true);
  const [periodicidade, setPeriodicidade] = useState<Periodicidade>(
    () => parsePeriodicidade(searchParams.get('periodicidade')) ?? Periodicidade.Anual
  );

  // Form data
  const [formData, setFormData] = useState({
    // Clínica
    clinicaNome: '',
    clinicaTelefone: '',
    // Responsável
    nome: '',
    email: '',
    senha: '',
    // Plano
    planoId: ''
  });

  const steps = [
    { number: 1, label: 'Clínica', icon: Building2 },
    { number: 2, label: 'Responsável', icon: User },
  ];
  const lastStep = steps.length;

  // Fetch planos on mount
  useEffect(() => {
    fetchPlanos();
  }, []);

  const fetchPlanos = async () => {
    setPlanosLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/Planos`);
      const result = await response.json();
      const planoAtivo: Plano | undefined = result.isSuccess && Array.isArray(result.data) ? result.data[0] : undefined;
      if (planoAtivo) {
        setPlano(planoAtivo);
        setFormData(prev => ({ ...prev, planoId: planoAtivo.id }));
        // Se a periodicidade pedida não estiver entre os preços do plano, usa a primeira disponível.
        if (planoAtivo.precos?.length) {
          setPeriodicidade(atual =>
            planoAtivo.precos.some(p => p.meses === atual) ? atual : planoAtivo.precos[0].meses
          );
        }
      } else {
        toast.error('Erro ao carregar planos disponíveis.');
      }
    } catch (err) {
      console.error('Erro ao buscar planos:', err);
      toast.error('Erro ao conectar com o servidor.');
    } finally {
      setPlanosLoading(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError('');
  };

  // Validations per step
  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1: {
        if (!formData.clinicaNome.trim()) { setError('Informe o nome da clínica.'); return false; }
        const phoneClean = formData.clinicaTelefone.replace(/\D/g, '');
        if (phoneClean.length < 10) { setError('Telefone inválido.'); return false; }
        if (!formData.planoId) { setError('Não foi possível carregar o plano. Recarregue a página.'); return false; }
        return true;
      }
      case 2: {
        if (!formData.nome.trim()) { setError('Informe o nome do responsável.'); return false; }
        if (!formData.email.trim() || !/\S+@\S+\.\S+/.test(formData.email)) { setError('Email inválido.'); return false; }
        if (formData.senha.length < 6) { setError('A senha deve ter no mínimo 6 caracteres.'); return false; }
        return true;
      }
      default: return true;
    }
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
      setError('');
    }
  };

  const handlePrev = () => {
    setCurrentStep(prev => prev - 1);
    setError('');
  };

  const handleSubmit = async () => {
    if (!validateStep(lastStep)) return;

    setSubmitting(true);
    setError('');

    const payload = {
      clinicaNome: formData.clinicaNome.trim(),
      clinicaTelefone: formData.clinicaTelefone.replace(/\D/g, ''),
      nome: formData.nome.trim(),
      email: formData.email.trim(),
      senha: formData.senha,
      planoId: formData.planoId,
      periodicidade
    };

    try {
      const response = await fetch(`${API_BASE_URL}/CadastroPublico`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (result.isSuccess) {
        setSuccess(true);
        toast.success('Clínica registrada com sucesso!');
      } else {
        const errMsg = result.errors && result.errors.length > 0
          ? result.errors[0].message
          : 'Erro ao registrar clínica.';
        setError(errMsg);
        toast.error(errMsg);
      }
    } catch (err: any) {
      const msg = err.message || 'Erro ao conectar com o servidor.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const passwordStrength = getPasswordStrength(formData.senha);

  // Success: show dedicated success page
  if (success) {
    return <RegistroSucesso />;
  }

  return (
    <div className="registro-page">
      {/* Left Panel - Branding & Persuasion */}
      <div className="registro-left">
        <div className="registro-left-content">
          <img
            src="/odontech_logo_branco.svg"
            alt="OdonTech"
          />
          <h2 className="registro-left-tagline">
            A gestão da sua clínica, <span>simplificada</span>.
          </h2>
          <p className="registro-left-desc">
            Cadastre sua clínica em poucos minutos e tenha acesso a uma plataforma completa para gerenciar pacientes, agendamentos e finanças.
          </p>

          <div className="registro-features">
            <div className="registro-feature-item">
              <div className="registro-feature-icon">
                <CalendarCheck size={20} />
              </div>
              <div className="registro-feature-text">
                <h4>Agenda Inteligente</h4>
                <p>Gerencie horários e agendamentos com facilidade.</p>
              </div>
            </div>

            <div className="registro-feature-item">
              <div className="registro-feature-icon">
                <BarChart3 size={20} />
              </div>
              <div className="registro-feature-text">
                <h4>Controle Financeiro</h4>
                <p>Acompanhe receitas, pagamentos e relatórios.</p>
              </div>
            </div>

            <div className="registro-feature-item">
              <div className="registro-feature-icon">
                <Shield size={20} />
              </div>
              <div className="registro-feature-text">
                <h4>Seguro e Confiável</h4>
                <p>Seus dados protegidos com criptografia de ponta.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="registro-right">
        <div className="registro-right-inner">
          <div className="registro-right-header">
            <h1>Crie sua conta</h1>
            <p>Preencha os dados abaixo para registrar sua clínica</p>
          </div>

          {/* Stepper */}
          <div className="registro-stepper">
            {steps.map((step, idx) => (
              <React.Fragment key={step.number}>
                <div className="registro-step">
                  <div className={`registro-step-dot ${currentStep === step.number ? 'active' : ''} ${currentStep > step.number ? 'completed' : ''}`}>
                    {currentStep > step.number ? <CheckCircle2 size={16} /> : step.number}
                  </div>
                  <span className={`registro-step-label ${currentStep === step.number ? 'active' : ''} ${currentStep > step.number ? 'completed' : ''}`}>
                    {step.label}
                  </span>
                </div>
                {idx < steps.length - 1 && (
                  <div className={`registro-step-line ${currentStep > step.number ? 'completed' : ''}`} />
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Form Card */}
          <div className="registro-card" key={currentStep}>
            {error && (
              <div className="registro-error">
                <AlertCircle size={16} />
                {error}
              </div>
            )}

            {/* Step 1: Clínica */}
            {currentStep === 1 && (
              <>
                <div className="registro-section-title">
                  <Building2 size={20} /> Dados da Clínica
                </div>
                <div className="registro-form-grid">
                  <div className="registro-form-group full-width">
                    <label>Nome da Clínica <span className="required">*</span></label>
                    <input
                      type="text"
                      placeholder="Ex: Clínica OdontoSorriso"
                      value={formData.clinicaNome}
                      onChange={e => handleChange('clinicaNome', e.target.value)}
                      maxLength={100}
                    />
                  </div>
                  <div className="registro-form-group full-width">
                    <label>Telefone <span className="required">*</span></label>
                    <input
                      type="text"
                      placeholder="(00) 00000-0000"
                      value={applyPhoneMask(formData.clinicaTelefone)}
                      onChange={e => handleChange('clinicaTelefone', e.target.value.replace(/\D/g, ''))}
                      maxLength={15}
                    />
                  </div>
                </div>
              </>
            )}

            {/* Step 2: Responsável */}
            {currentStep === 2 && (
              <>
                <div className="registro-section-title">
                  <User size={20} /> Dados do Responsável
                </div>
                <div className="registro-form-grid">
                  <div className="registro-form-group full-width">
                    <label>Nome Completo <span className="required">*</span></label>
                    <input
                      type="text"
                      placeholder="Seu nome completo"
                      value={formData.nome}
                      onChange={e => handleChange('nome', e.target.value)}
                      maxLength={100}
                    />
                  </div>
                  <div className="registro-form-group full-width">
                    <label>Email <span className="required">*</span></label>
                    <input
                      type="email"
                      placeholder="seu@email.com"
                      value={formData.email}
                      onChange={e => handleChange('email', e.target.value)}
                      maxLength={100}
                    />
                  </div>
                  <div className="registro-form-group full-width">
                    <label>Senha <span className="required">*</span></label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Mínimo 6 caracteres"
                        value={formData.senha}
                        onChange={e => handleChange('senha', e.target.value)}
                        maxLength={255}
                        style={{ paddingRight: '44px' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        style={{
                          position: 'absolute',
                          right: '12px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: 'var(--text-muted)',
                          padding: '4px',
                          display: 'flex'
                        }}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {formData.senha && (
                      <>
                        <div className="password-strength-bar">
                          {[1, 2, 3, 4, 5].map(i => (
                            <div
                              key={i}
                              className={`password-strength-segment ${i <= passwordStrength.level ? `filled ${passwordStrength.key}` : ''}`}
                            />
                          ))}
                        </div>
                        <span className={`password-strength-label ${passwordStrength.key}`}>
                          Força: {passwordStrength.label}
                        </span>
                      </>
                    )}
                    <span className="input-hint">Use letras maiúsculas, números e caracteres especiais</span>
                  </div>
                </div>
              </>
            )}

            {/* Step 1 (cont.): Periodicidade */}
            {currentStep === 1 && (
              <>
                <div className="registro-section-title" style={{ marginTop: '24px' }}>
                  <CreditCard size={20} /> Escolha o melhor plano para você:
                </div>
                {planosLoading ? (
                  <div className="registro-loading">
                    <div className="spinner" />
                    <span>Carregando planos...</span>
                  </div>
                ) : plano?.precos?.length ? (
                  <PeriodicidadeSelector
                    precos={plano.precos}
                    value={periodicidade}
                    onChange={setPeriodicidade}
                    aviso="Nenhum cartão de crédito é necessário para se cadastrar."
                  />
                ) : (
                  <p className="input-hint">Não foi possível carregar os preços do plano.</p>
                )}
              </>
            )}

            {/* Navigation */}
            <div className="registro-actions">
              {currentStep > 1 ? (
                <button
                  className="registro-btn registro-btn-secondary"
                  onClick={handlePrev}
                  type="button"
                >
                  <ArrowLeft size={18} /> Voltar
                </button>
              ) : (
                <div />
              )}

              {currentStep < lastStep ? (
                <button
                  className="registro-btn registro-btn-primary"
                  onClick={handleNext}
                  type="button"
                >
                  Próximo <ArrowRight size={18} />
                </button>
              ) : (
                <button
                  className="registro-btn registro-btn-primary"
                  onClick={handleSubmit}
                  disabled={submitting}
                  type="button"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={18} className="spinner" style={{ border: 'none', width: '18px', height: '18px' }} />
                      Registrando...
                    </>
                  ) : (
                    <>
                      Registrar Clínica <CheckCircle2 size={18} />
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Login link */}
          <div className="registro-login-link">
            Já possui uma conta? <a href="/entrar">Faça login</a>
          </div>
        </div>
      </div>
    </div>
  );
}
