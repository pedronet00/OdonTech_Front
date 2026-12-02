import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

/*
 * As datas do GET /dashboard vêm no horário de Brasília e sem fuso ("2026-12-02T10:00:00").
 * parseISO lê esse formato como hora local e format devolve a mesma hora de parede:
 * nenhuma conversão de UTC acontece. O "agora" da tela é `geradoEm`, não o relógio do navegador.
 */
export const parseData = (value: string) => parseISO(value);

/** "10:00" */
export const hora = (value: string) => format(parseData(value), 'HH:mm');

/** "02/12" */
export const diaMes = (value: string) => format(parseData(value), 'dd/MM');

/** "2026-12-02", para os links da agenda (?data=). */
export const dataIso = (value: string) => format(parseData(value), 'yyyy-MM-dd');

/** "quarta-feira, 2 de dezembro" */
export const dataPorExtenso = (value: string) => format(parseData(value), "EEEE, d 'de' MMMM", { locale: ptBR });

/** "qui" */
const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const diaSemanaCurto = (value: string) => DIAS_CURTOS[parseData(value).getDay()];

/** "quinta-feira" */
export const diaSemana = (value: string) => format(parseData(value), 'EEEE', { locale: ptBR });

/** Compara duas datas do endpoint (mesmo fuso). */
export const antesDe = (a: string, b: string) => parseData(a).getTime() < parseData(b).getTime();

export function saudacao(geradoEm: string) {
  const h = parseData(geradoEm).getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const moeda = (value: number) => brl.format(value);

const pct = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** "12,5%". O valor já vem em pontos percentuais (0–100). */
export const percentual = (value: number) => `${pct.format(value)}%`;

export const soDigitos = (telefone: string) => telefone.replace(/\D/g, '');
export const linkTelefone = (telefone: string) => `tel:${soDigitos(telefone)}`;
export const linkWhatsApp = (telefone: string) => `https://wa.me/55${soDigitos(telefone)}`;

/** "1 paciente" / "3 pacientes" */
export const plural = (n: number, singular: string, pluralForm = `${singular}s`) => `${n} ${n === 1 ? singular : pluralForm}`;
