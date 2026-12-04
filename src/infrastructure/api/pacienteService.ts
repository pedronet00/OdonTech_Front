import ApiClient from './apiClient';

/**
 * Ativação de pacientes (perfis Profissional e SuperAdmin; secretária recebe 403).
 * Paciente inativo mantém o histórico, mas não recebe novos agendamentos nem atendimentos
 * e não conta no limite do plano. Reativar pode falhar com 400 se o plano estiver no limite.
 */

export const inativarPaciente = (id: string) => ApiClient.patch<boolean>(`/pacientes/${id}/inativar`);

export const reativarPaciente = (id: string) => ApiClient.patch<boolean>(`/pacientes/${id}/reativar`);
