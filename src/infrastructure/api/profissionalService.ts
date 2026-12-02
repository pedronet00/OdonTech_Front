import ApiClient from './apiClient';

/**
 * Ativação de profissionais (só perfil profissional). A API recusa, com 400, desativar
 * a si mesmo ou o último profissional ativo.
 */

export const desativarProfissional = (id: string) => ApiClient.patch<unknown>(`/profissionais/${id}/desativar`);

export const reativarProfissional = (id: string) => ApiClient.patch<unknown>(`/profissionais/${id}/reativar`);
