import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { FileText, LogOut, AlertCircle, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../application/contexts/AuthContext';
import { useTheme } from '../../application/contexts/ThemeContext';
import { obterMinhaAssinatura } from '../../infrastructure/api/assinaturaService';
import type { DocumentoCobrancaResponse } from '../../domain/models/types';
import { DocumentoCobrancaForm } from '../components/DocumentoCobrancaForm';
import { PaymentLinkModal } from '../components/PaymentLinkModal';
import { errorMessage } from '../../utils/apiErrors';
import './DocumentoPendente.css';

/**
 * O trial acabou e falta o CPF/CNPJ para gerar a cobrança. Fica fora do Layout:
 * as demais rotas respondem 402 até o documento ser informado.
 */
export function DocumentoPendente() {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const { logout, isSecretaria } = useAuth();
  const [paymentLink, setPaymentLink] = useState<string | null>(null);
  const [verificando, setVerificando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  // O documento só pode ser informado pelo profissional; a secretária nunca chega aqui pelo login.
  if (isSecretaria) return <Navigate to="/" replace />;

  const sair = () => {
    logout();
    navigate('/entrar', { replace: true });
  };

  const handleSaved = async (response: DocumentoCobrancaResponse) => {
    if (response.paymentLink) {
      setPaymentLink(response.paymentLink);
      return;
    }
    setVerificando(true);
    setAviso(null);
    try {
      const assinatura = await obterMinhaAssinatura();
      if (!assinatura.bloqueada) {
        toast.success('Documento salvo.');
        navigate('/', { replace: true });
      } else {
        setAviso('Documento salvo, mas o acesso da clínica continua bloqueado. Tente entrar novamente em instantes.');
      }
    } catch (err) {
      setAviso(errorMessage(err, 'Documento salvo, mas não foi possível verificar a assinatura.'));
    } finally {
      setVerificando(false);
    }
  };

  return (
    <div className="doc-pendente-page">
      <div className="doc-pendente-card animate-fade-in">
        <img src={isDark ? '/odontech_logo_horizontal_branco.svg' : '/odontech_logo_horizontal_azul.svg'} alt="OdonTech" className="doc-pendente-logo" />
        <div className="doc-pendente-icon" aria-hidden="true">
          <FileText size={32} />
        </div>
        <h1>Informe o CPF ou CNPJ para continuar</h1>
        <p className="doc-pendente-desc">
          O período de teste terminou. Para gerar a cobrança da assinatura e liberar o acesso ao sistema,
          informe o CPF ou o CNPJ da clínica.
        </p>

        <DocumentoCobrancaForm submitLabel="Continuar" onSaved={handleSaved} />

        {verificando && (
          <p className="doc-pendente-status"><Loader2 size={16} className="doc-pendente-spin" /> Verificando a assinatura...</p>
        )}
        {aviso && (
          <p className="doc-pendente-aviso" role="alert"><AlertCircle size={16} /> {aviso}</p>
        )}

        <button type="button" className="doc-pendente-sair" onClick={sair}>
          <LogOut size={16} /> Sair
        </button>
      </div>

      {paymentLink && (
        <PaymentLinkModal
          paymentLink={paymentLink}
          description="A cobrança da sua assinatura foi gerada. Para liberar o acesso ao sistema, realize o pagamento."
          onClose={sair}
          closeLabel="Sair"
        />
      )}
    </div>
  );
}
