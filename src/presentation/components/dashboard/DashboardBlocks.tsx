import type { ReactNode } from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import type { DashboardDia } from '../../../domain/models/types';
import { diaMes, diaSemana, diaSemanaCurto, linkTelefone, linkWhatsApp, plural } from './dashboardUtils';

/** Telefone com as ações de ligar e WhatsApp. O texto já vem formatado da API. */
export function Contato({ telefone }: { telefone: string | null }) {
  if (!telefone) return null;
  return (
    <span className="db-contato">
      <span className="db-contato-num">{telefone}</span>
      <a href={linkTelefone(telefone)} className="db-icon-btn" title={`Ligar para ${telefone}`} aria-label={`Ligar para ${telefone}`}>
        <Phone size={14} />
      </a>
      <a href={linkWhatsApp(telefone)} target="_blank" rel="noopener noreferrer" className="db-icon-btn db-icon-wa"
        title="Conversar no WhatsApp" aria-label={`WhatsApp de ${telefone}`}>
        <MessageCircle size={14} />
      </a>
    </span>
  );
}

interface BlocoProps {
  id?: string;
  titulo: ReactNode;
  icone?: ReactNode;
  acao?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Card de um bloco do dashboard: título, ação opcional à direita e conteúdo. */
export function Bloco({ id, titulo, icone, acao, className = '', children }: BlocoProps) {
  return (
    <section id={id} className={`glass-panel db-bloco ${className}`}>
      <header className="db-bloco-head">
        <h2>{icone}{titulo}</h2>
        {acao}
      </header>
      {children}
    </section>
  );
}

/** Placeholder do bloco enquanto o primeiro GET não chega. */
export function BlocoSkeleton({ linhas = 3, className = '' }: { linhas?: number; className?: string }) {
  return (
    <div className={`glass-panel db-bloco ${className}`} aria-hidden="true">
      <div className="db-skel db-skel-titulo" />
      {Array.from({ length: linhas }, (_, i) => <div key={i} className="db-skel db-skel-linha" />)}
    </div>
  );
}

/**
 * Próximos 7 dias: barras de uma série só, na cor primária, com o total escrito acima de cada barra.
 * Cada barra é um botão que abre a agenda naquele dia; o tooltip aparece no hover e no foco.
 */
export function ProximosDiasChart({ dias, onSelecionar }: { dias: DashboardDia[]; onSelecionar: (dia: DashboardDia) => void }) {
  const max = Math.max(1, ...dias.map(d => d.total));
  return (
    <div className="db-chart" role="list" aria-label="Agendamentos nos próximos 7 dias">
      {dias.map(d => {
        const texto = `${diaSemana(d.data)}, ${diaMes(d.data)}: ${plural(d.total, 'agendamento')}`;
        return (
          <div key={d.data} className="db-chart-col" role="listitem">
            <button type="button" className="db-chart-btn" onClick={() => onSelecionar(d)} aria-label={`${texto}. Abrir na agenda`}>
              <span className="db-chart-tip" aria-hidden="true">{texto}</span>
              <span className="db-chart-valor">{d.total}</span>
              <span className="db-chart-area">
                <span className={`db-chart-bar ${d.total === 0 ? 'vazio' : ''}`} style={{ height: d.total === 0 ? undefined : `${(d.total / max) * 100}%` }} />
              </span>
              <span className="db-chart-dia">{diaSemanaCurto(d.data)}</span>
              <span className="db-chart-data">{diaMes(d.data)}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
