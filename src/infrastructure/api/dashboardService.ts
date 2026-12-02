import ApiClient from './apiClient';
import type { Dashboard } from '../../domain/models/types';

/** Tela inicial. A clínica (e o escopo profissional/clínica) vem do token. */
export const obterDashboard = () => ApiClient.get<Dashboard>('/dashboard');

/** Texto exato da API quando o SuperAdmin ainda não escolheu uma clínica. */
export const ERRO_SEM_CLINICA = 'Nenhuma clínica selecionada no token.';
