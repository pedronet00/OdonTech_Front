import { AlertTriangle, ExternalLink } from 'lucide-react';
import './PaymentLinkModal.css';

interface PaymentLinkModalProps {
  paymentLink: string;
  title?: string;
  description?: string;
  hint?: string;
  /** Sem onClose o modal não pode ser fechado (ex.: login bloqueado). */
  onClose?: () => void;
  closeLabel?: string;
}

export function PaymentLinkModal({
  paymentLink,
  title = 'Pagamento Pendente',
  description = 'Para liberar o acesso ao sistema, é necessário realizar o pagamento da sua assinatura.',
  hint = 'Após o pagamento, faça login novamente para acessar o sistema.',
  onClose,
  closeLabel = "Fechar",
}: PaymentLinkModalProps) {
  return (
    <div className="payment-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="payment-modal-title">
      <div className="payment-modal">
        <div className="payment-modal-icon">
          <AlertTriangle size={48} />
        </div>
        <h2 className="payment-modal-title" id="payment-modal-title">{title}</h2>
        <p className="payment-modal-description">{description}</p>
        <a
          href={paymentLink}
          target="_blank"
          rel="noopener noreferrer"
          className="payment-modal-btn"
        >
          <ExternalLink size={18} />
          Realizar Pagamento
        </a>
        {hint && <p className="payment-modal-hint">{hint}</p>}
        {onClose && (
          <button type="button" className="payment-modal-close" onClick={onClose}>
            {closeLabel}
          </button>
        )}
      </div>
    </div>
  );
}
