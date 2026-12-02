import ApiClient from './apiClient';
import type { AtualizarClinicaRequest, Clinica } from '../../domain/models/types';

export interface ClinicaConfiguracoes {
  clinicaId: string;
  nomeClinica: string;
  permiteAlterarAtendimentosConcluidos: boolean;
  profissionaisSoPodemVerSeusAtendimentos: boolean;
}

/** O clinicaId vem da claim clinica_id do token. */
export const obterClinica = (clinicaId: string) => ApiClient.get<Clinica>(`/clinica/${clinicaId}`);

/** Edita os dados da clínica (fora do onboarding). O documento não é alterado aqui. */
export const atualizarClinica = (dto: AtualizarClinicaRequest) => ApiClient.put<Clinica>('/clinica', dto);

export const obterConfiguracoesClinica = (clinicaId: string) =>
  ApiClient.get<ClinicaConfiguracoes>(`/clinicas/configuracoes/${clinicaId}`);
