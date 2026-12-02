import ApiClient from './apiClient';
import type {
  OnboardingDadosClinicaRequest, OnboardingDocumentosRequest,
  OnboardingDocumentosResponse, OnboardingStatus
} from '../../domain/models/types';

/** Status do assistente, calculado pelo back a partir dos dados da clínica. */
export const obterOnboarding = () => ApiClient.get<OnboardingStatus>('/onboarding');

/** Etapa 1. Devolve o status já atualizado. */
export const salvarDadosClinicaOnboarding = (dto: OnboardingDadosClinicaRequest) =>
  ApiClient.put<OnboardingStatus>('/onboarding/dados-clinica', dto);

/** Etapa 2. Se o trial já tinha acabado, vem paymentLink com a cobrança criada na hora. */
export const salvarDocumentosOnboarding = (dto: OnboardingDocumentosRequest) =>
  ApiClient.put<OnboardingDocumentosResponse>('/onboarding/documentos', dto);

/** Serve para "Concluir" e para "Pular por enquanto". Pode ser chamado de novo sem erro. */
export const concluirOnboarding = () => ApiClient.post<OnboardingStatus>('/onboarding/concluir');
