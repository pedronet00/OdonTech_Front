import { ApiError } from '../infrastructure/api/apiClient';

/** Mensagem do erro (a primeira da API, se houver) ou o texto padrão. */
export const errorMessage = (err: unknown, fallback: string) =>
  err instanceof Error && err.message ? err.message : fallback;

/** Código do primeiro erro da API (ex.: "CRO_PENDENTE"), ou null. */
export const errorCode = (err: unknown): string | null =>
  err instanceof ApiError ? err.errors[0]?.code ?? null : null;
