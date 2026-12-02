import { Periodicidade } from '../domain/models/types';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatBRL = (value: number) => brl.format(value);

/**
 * Data no formato dd/mm/aaaa. As datas da assinatura chegam como meia-noite UTC
 * ("2027-11-30T00:00:00Z"); formatar em UTC evita exibir o dia anterior no fuso do Brasil.
 */
export function formatDateBR(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (isNaN(date.getTime())) return value;
  return date.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

/** Texto do ciclo de cobrança: "por ano", "a cada 6 meses", "por mês". */
export function descricaoCiclo(meses: Periodicidade): string {
  if (meses === Periodicidade.Anual) return 'por ano';
  if (meses === Periodicidade.Mensal) return 'por mês';
  return `a cada ${meses} meses`;
}

/** Sufixo curto do ciclo: "/ano", "/semestre", "/mês". */
export function sufixoCiclo(meses: Periodicidade): string {
  if (meses === Periodicidade.Anual) return '/ano';
  if (meses === Periodicidade.Semestral) return '/semestre';
  return '/mês';
}
