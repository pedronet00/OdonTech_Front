import type { AtualizarClinicaRequest, Clinica } from '../domain/models/types';
import { applyCepMask, applyPhoneMask } from './masks';

/** Valores do formulário, como o usuário digita (com máscara). */
export interface ClinicaDadosValues {
  nome: string;
  telefone: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  cep: string;
}

export const CLINICA_DADOS_VAZIO: ClinicaDadosValues = {
  nome: '', telefone: '', logradouro: '', numero: '', complemento: '',
  bairro: '', cidade: '', estado: '', cep: ''
};

export function clinicaParaValues(clinica: Clinica): ClinicaDadosValues {
  return {
    nome: clinica.nome ?? '',
    telefone: applyPhoneMask(clinica.telefone ?? ''),
    logradouro: clinica.logradouro ?? '',
    numero: clinica.numero ? String(clinica.numero) : '',
    complemento: clinica.complemento ?? '',
    bairro: clinica.bairro ?? '',
    cidade: clinica.cidade ?? '',
    estado: clinica.estado ?? '',
    cep: applyCepMask(clinica.cep ?? '')
  };
}

const UFS = new Set([
  'AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA',
  'PB', 'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO'
]);

/**
 * Valida e monta o corpo de PUT /clinica (e da etapa 1 do onboarding).
 * Nome e telefone são obrigatórios. O endereço é opcional, mas se algum campo for
 * preenchido, todos passam a ser obrigatórios (exceto complemento).
 */
export function montarClinicaDados(v: ClinicaDadosValues):
  { ok: true; data: AtualizarClinicaRequest } | { ok: false; erro: string } {
  const nome = v.nome.trim();
  const telefone = v.telefone.replace(/\D/g, '');
  if (!nome) return { ok: false, erro: 'Informe o nome da clínica.' };
  if (telefone.length < 10) return { ok: false, erro: 'Informe um telefone válido, com DDD.' };

  const logradouro = v.logradouro.trim();
  const numero = v.numero.trim();
  const complemento = v.complemento.trim();
  const bairro = v.bairro.trim();
  const cidade = v.cidade.trim();
  const estado = v.estado.trim().toUpperCase();
  const cep = v.cep.replace(/\D/g, '');

  const temEndereco = !!(logradouro || numero || complemento || bairro || cidade || estado || cep);
  if (!temEndereco) {
    return {
      ok: true,
      data: { nome, telefone, logradouro: null, numero: null, complemento: null, bairro: null, cidade: null, estado: null, cep: null }
    };
  }

  if (!logradouro) return { ok: false, erro: 'Informe o logradouro do endereço.' };
  if (!numero || Number(numero) <= 0) return { ok: false, erro: 'Informe o número do endereço.' };
  if (!bairro) return { ok: false, erro: 'Informe o bairro do endereço.' };
  if (!cidade) return { ok: false, erro: 'Informe a cidade do endereço.' };
  if (!UFS.has(estado)) return { ok: false, erro: 'Informe o estado (UF) com 2 letras, ex.: SP.' };
  if (cep.length !== 8) return { ok: false, erro: 'Informe um CEP com 8 dígitos.' };

  return {
    ok: true,
    data: {
      nome, telefone, logradouro, numero: Number(numero), complemento: complemento || null,
      bairro, cidade, estado, cep: `${cep.slice(0, 5)}-${cep.slice(5)}`
    }
  };
}

