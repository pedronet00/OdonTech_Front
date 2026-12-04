import ApiClient from './apiClient';
import type { Novidade } from '../../domain/models/types';

/** Novidades publicadas, da mais recente para a mais antiga, com a leitura do usuário logado. */
export const listarNovidades = (apenasNaoLidas = false) =>
  ApiClient.get<Novidade[]>(`/novidades${apenasNaoLidas ? '?apenasNaoLidas=true' : ''}`);

/** Total de novidades não lidas pelo usuário logado (para o badge). */
export const obterTotalNaoLidas = () =>
  ApiClient.get<{ total: number }>('/novidades/nao-lidas/total').then(r => r.total);

/** Pode ser chamada mais de uma vez para a mesma novidade sem erro. */
export const marcarNovidadeComoVista = (id: string) =>
  ApiClient.post<boolean>(`/novidades/${id}/visualizar`);

/** Devolve quantas foram marcadas agora. */
export const marcarTodasNovidadesComoVistas = () =>
  ApiClient.post<number>('/novidades/visualizar-todas');
