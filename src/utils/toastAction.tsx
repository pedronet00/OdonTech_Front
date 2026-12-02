import toast from 'react-hot-toast';

/** Toast de erro com um botão de atalho (ex.: "Ir para o perfil"). */
export function toastErrorWithAction(message: string, actionLabel: string, onAction: () => void) {
  toast.error(t => (
    <span style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-start' }}>
      {message}
      <button
        type="button"
        className="btn btn-secondary"
        style={{ padding: '4px 10px', fontSize: '0.8rem' }}
        onClick={() => { toast.dismiss(t.id); onAction(); }}
      >
        {actionLabel}
      </button>
    </span>
  ), { duration: 8000 });
}
