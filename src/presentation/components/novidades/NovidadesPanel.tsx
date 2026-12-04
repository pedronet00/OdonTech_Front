import { useEffect, useState } from 'react';
import { format, isValid, parseISO } from 'date-fns';
import { Bell, CheckCheck, X } from 'lucide-react';
import type { Novidade } from '../../../domain/models/types';
import './Novidades.css';

/** Acima disso (em caracteres ou linhas) a novidade aparece resumida, com "Ler mais". */
const LIMITE_CARACTERES = 220;
const LIMITE_LINHAS = 4;

/** "04/12/2026". A data vem sem fuso; parseISO a lê como hora local, sem converter de UTC. */
const formatarData = (value: string) => {
  const date = parseISO(value);
  return isValid(date) ? format(date, 'dd/MM/yyyy') : value;
};

const isLonga = (conteudo: string) =>
  conteudo.length > LIMITE_CARACTERES || conteudo.split('\n').length > LIMITE_LINHAS;

const resumo = (conteudo: string) =>
  `${conteudo.split('\n').slice(0, LIMITE_LINHAS).join('\n').slice(0, LIMITE_CARACTERES).trimEnd()}…`;

/** Texto do badge: "9+" acima de 9. */
const textoBadge = (total: number) => (total > 9 ? '9+' : String(total));

interface NovidadesButtonProps {
  total: number;
  onClick: () => void;
  className?: string;
  /** Mostra o rótulo "Novidades" ao lado do ícone (barra lateral expandida). */
  showLabel?: boolean;
}

/** Sino com o badge de não lidas. */
export function NovidadesButton({ total, onClick, className, showLabel }: NovidadesButtonProps) {
  const label = total > 0 ? `Novidades (${total} não ${total === 1 ? 'lida' : 'lidas'})` : 'Novidades';
  return (
    <button type="button" className={className} onClick={onClick} title={label} aria-label={label}>
      <span className="nov-bell">
        <Bell className="nav-icon" />
        {total > 0 && <span className="nov-badge" aria-hidden="true">{textoBadge(total)}</span>}
      </span>
      {showLabel && <span>Novidades</span>}
    </button>
  );
}

interface NovidadesPanelProps {
  novidades: Novidade[] | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onRetry: () => void;
  onMarcarComoVista: (novidade: Novidade) => void;
  onMarcarTodas: () => void;
}

/** Gaveta lateral com as novidades. Abrir não marca nada; só expandir ou abrir uma novidade. */
export function NovidadesPanel({ novidades, loading, error, onClose, onRetry, onMarcarComoVista, onMarcarTodas }: NovidadesPanelProps) {
  const temNaoLidas = !!novidades?.some(n => !n.visualizada);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="nov-overlay" onClick={onClose}>
      <aside
        className="nov-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="nov-panel-title"
        onClick={e => e.stopPropagation()}
      >
        <header className="nov-head">
          <h2 id="nov-panel-title" className="nov-title"><Bell size={18} /> Novidades</h2>
          <div className="nov-head-actions">
            {temNaoLidas && (
              <button type="button" className="nov-link" onClick={onMarcarTodas}>
                <CheckCheck size={15} /> Marcar todas como lidas
              </button>
            )}
            <button type="button" className="action-btn" onClick={onClose} aria-label="Fechar novidades" autoFocus>
              <X size={20} />
            </button>
          </div>
        </header>

        <div className="nov-body">
          {loading && !novidades ? (
            <p className="nov-state">Carregando novidades...</p>
          ) : error && !novidades ? (
            <div className="nov-state nov-state-error">
              <p>{error}</p>
              <button type="button" className="btn btn-secondary" onClick={onRetry}>Tentar novamente</button>
            </div>
          ) : !novidades || novidades.length === 0 ? (
            <p className="nov-state">Nenhuma novidade por enquanto.</p>
          ) : (
            <ul className="nov-list">
              {novidades.map(n => (
                <NovidadeItem key={n.id} novidade={n} onMarcarComoVista={onMarcarComoVista} />
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}

function NovidadeItem({ novidade, onMarcarComoVista }: { novidade: Novidade; onMarcarComoVista: (n: Novidade) => void }) {
  const [expandida, setExpandida] = useState(false);
  const longa = isLonga(novidade.conteudo);
  const naoLida = !novidade.visualizada;

  const alternar = () => {
    if (!expandida) onMarcarComoVista(novidade);
    setExpandida(e => !e);
  };

  return (
    <li className={`nov-item ${naoLida ? 'is-unread' : ''}`}>
      <div className="nov-item-head">
        {naoLida && <span className="nov-dot" aria-label="Não lida" />}
        <h3 className="nov-item-title">{novidade.titulo}</h3>
      </div>
      <time className="nov-item-date" dateTime={novidade.publicadaEm}>{formatarData(novidade.publicadaEm)}</time>
      {/* Texto simples: renderizado como texto, com as quebras de linha preservadas pelo CSS. */}
      <p className="nov-item-text">{longa && !expandida ? resumo(novidade.conteudo) : novidade.conteudo}</p>
      <div className="nov-item-actions">
        {longa ? (
          <button type="button" className="nov-link" onClick={alternar} aria-expanded={expandida}>
            {expandida ? 'Mostrar menos' : 'Ler mais'}
          </button>
        ) : naoLida && (
          <button type="button" className="nov-link" onClick={() => onMarcarComoVista(novidade)}>
            Marcar como lida
          </button>
        )}
      </div>
    </li>
  );
}
