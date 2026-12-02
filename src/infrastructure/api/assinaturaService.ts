import ApiClient from './apiClient';
import { API_BASE_URL } from '../config/api';
import type { Assinatura, DocumentoCobrancaResponse, Periodicidade } from '../../domain/models/types';

/** As rotas de assinatura ficam em /api (sem /v1). A clínica vem do token. */
const ASSINATURAS_URL = `${API_BASE_URL.replace('/api/v1', '/api')}/Assinaturas`;

export const obterMinhaAssinatura = () => ApiClient.get<Assinatura>(`${ASSINATURAS_URL}/minha`);

/** Só é aceito enquanto a assinatura está em trial; fora disso a API responde 400. */
export const alterarPeriodicidade = (periodicidade: Periodicidade) =>
  ApiClient.put<unknown>(`${ASSINATURAS_URL}/periodicidade?periodicidade=${periodicidade}`);

/** Exige perfil Profissional (secretária recebe 403). Funciona mesmo com a assinatura bloqueada. */
export const cancelarAssinatura = () => ApiClient.post<boolean>(`${ASSINATURAS_URL}/cancelar`);

/** CPF ou CNPJ, com ou sem máscara. Só perfil profissional. Erros de validação vêm em 400. */
export const atualizarDocumento = (documento: string) =>
  ApiClient.put<DocumentoCobrancaResponse>(`${ASSINATURAS_URL}/documento`, { documento });
