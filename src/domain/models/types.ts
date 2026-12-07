export interface Endereco {
  logradouro: string;
  numero: number;
  complemento: string | null;
  bairro: string;
  cidade: string;
  estado: string;
  cep: string;
}

export interface Patient {
  id: string;
  nome: string;
  email: string | null;
  cpf: string | null;
  dataNascimento: string | null;
  sexo: string | number;
  convenio: number | null;
  telefone: string;
  clinicaId: string;
  nomeClinica?: string;
  possuiFichaAnamnese?: boolean;
  /** Inativo: mantém o histórico, mas não recebe novos agendamentos/atendimentos. */
  ativo: boolean;

  endereco?: Endereco | null;
  profissao?: string | null;
  nomeContatoEmergencia?: string | null;
  telefoneContatoEmergencia?: string | null;
  nomeUsuarioCriacao?: string | null;
  dataCriacao?: string | null;
}

export interface Atendimento {
  id: string;
  pacienteId: string;
  nomePaciente: string;
  profissionalId: string;
  nomeProfissional: string;
  dataAtendimento: string;
  descricao: string;
  dente?: number;
  tipoAtendimento: string;
  statusAtendimento: string;
  valorAtendimento: number;
  valorPendente: number;
  dataCriacao: string;
  dataAlteracao: string | null;
  nomeUsuarioCriacao?: string | null;
}

export interface TermoAssinatura {
  id: string;
  atendimentoId: string;
  pacienteId: string;
  nomePaciente: string;
  nomeProfissional: string;
  descricaoAtendimento: string;
  dataAtendimento: string;
  assinadoEmUtc: string;
  versaoTemplate: string;
  hashConteudo: string;
  hashDocumento: string;
  tamanhoPdfBytes: number;
}

export interface RecordEntry {
  id: string;
  patientId: string;
  date: string;
  anamnesis: string;
  procedure: string;
  notes: string;
}

export const CondicoesCardiacas = {
  Arritimia: 1,
  MarcaPasso: 2,
  Stent: 3,
  ProteseCardiaca: 4,
  ProlapsoValvulaCardiaca: 5,
  HistoricoEndocarditeBacteriana: 6,
  Infarto: 7,
  InsuficienciaCardiaca: 8,
  Outro: 9
} as const;
export type CondicoesCardiacas = typeof CondicoesCardiacas[keyof typeof CondicoesCardiacas];

export const CondicoesRespiratorias = {
  Asma: 1,
  Bronquite: 2,
  DPOC_Enfisema: 3,
  Rinite_Sinusite: 4,
  Tuberculose: 5,
  Outro: 6
} as const;
export type CondicoesRespiratorias = typeof CondicoesRespiratorias[keyof typeof CondicoesRespiratorias];

export const DeficienciaNecessidadeEspecial = {
  FisicaMotora: 1,
  Auditiva: 2,
  Visual: 3,
  Intelectual: 4,
  Multipla: 5,
  Outro: 6
} as const;
export type DeficienciaNecessidadeEspecial = typeof DeficienciaNecessidadeEspecial[keyof typeof DeficienciaNecessidadeEspecial];

export const DoencasAlteracoesNoSangue = {
  Anemia: 1,
  Hemofilia: 2,
  Leucemia: 3,
  AlteracaoPlaquetas: 4,
  DisturbioCoagulacao: 5,
  SangramentoFrequente: 6,
  Outro: 7
} as const;
export type DoencasAlteracoesNoSangue = typeof DoencasAlteracoesNoSangue[keyof typeof DoencasAlteracoesNoSangue];

export interface CondicaoCardiacaRequest {
  condicaoCardiaca: CondicoesCardiacas;
}

export interface CondicaoRespiratoriaRequest {
  condicaoRespiratoria: CondicoesRespiratorias;
}

export interface DeficienciaNecessidadeEspecialRequest {
  deficienciaNecessidadeEspecial: DeficienciaNecessidadeEspecial;
}

export interface DoencaSanguineaRequest {
  doencaSanguinea: DoencasAlteracoesNoSangue;
}

export interface FichaAnamnese {
  id?: string;
  pacienteId: string;
  nomePaciente?: string;

  apresentaAlgumaCondicaoNaoCitada: boolean;
  qualCondicaoNaoCitada: string | null;

  confirmouDeclaracao: boolean;
  dataConfirmacaoDeclaracao: string;

  estaAmamentando: boolean;

  estaGravida: boolean;
  gravidaHaQuantasSemanas: string | null;

  estaSobTratamentoMedico: boolean;
  qualTratamentoMedico: string | null;

  fazOuFezUsoDrogas: boolean;
  quaisDrogas: string | null;

  fazUsoBebidaAlcoolica: boolean;

  fezCirurgiaNosUltimosCincoAnos: boolean;
  qualCirurgia: string | null;

  jaTomouPenicilina: boolean;

  jaTeveConvulsoes: boolean;

  jaTeveReacaoAnestesiaDental: boolean;
  qualReacaoAnestesia: string | null;

  paControladaComMedicacao: boolean | null;

  portadorDoencaInfectoContagiosa: boolean;
  qualDoencaInfectoContagiosa: string | null;

  possuiAlergias: boolean;
  quaisAlergias: string | null;

  possuiDisfuncaoHepatica: boolean;
  qualDisfuncoesHepaticas: string | null;

  possuiSindromeCondicaoGeneticaNeurologicaAutoimuneMetabolica: boolean;
  qualSindromeCondicaoGeneticaNeurologicaAutoimuneMetabolica: string | null;

  precisaDeAdaptacao: boolean;
  qualAdaptacao: string | null;

  sofreuOuSofreDeMolestiaGraveNoFigado: boolean;

  sofreuOuSofreDeMolestiaGraveNosRins: boolean;

  temDiabetes: boolean;

  temProblemaCardiaco: boolean;
  qualProblemaCardiaco: string | null;

  tipoSangramento: boolean;

  tipoPA: string | number;

  tomandoAlgumMedicamento: boolean;
  quaisMedicamentos: string | null;

  bombinhaMedicacaoControle: boolean | null;
  possuiSangramentoProlongado: boolean | null;
  outrasCondicoesCardiacas: string | null;
  outrasCondicoesRespiratorias: string | null;
  outrasDeficienciasNecessidades: string | null;
  outrasDoencasSanguineas: string | null;

  // coleções auxiliares
  condicoesCardiacas: CondicaoCardiacaRequest[];
  condicoesRespiratorias: CondicaoRespiratoriaRequest[];
  deficiencias: DeficienciaNecessidadeEspecialRequest[];
  doencasSanguineas: DoencaSanguineaRequest[];

  dataCriacao?: string;
  dataAlteracao?: string | null;
}

export const FormaPagamentoEnum = {
  Credito: 0,
  Debito: 1,
  PIX: 2,
  Dinheiro: 3
} as const;

export type FormaPagamentoType = typeof FormaPagamentoEnum[keyof typeof FormaPagamentoEnum];

export const StatusPagamentoEnum = {
  Pendente: 0,
  Pago: 1,
  Cancelado: 2
} as const;

export type StatusPagamentoType = typeof StatusPagamentoEnum[keyof typeof StatusPagamentoEnum];

export interface Pagamento {
  id: string;
  pacienteId: string;
  nomePaciente: string;
  atendimentoId: string | null;
  dataAtendimento: string | null;
  valor: number;
  formaPagamento: string; // The GET returns string names like "Debito", "PIX"
  dataVencimento: string;
  statusPagamento: string; // The GET returns string names like "Pago"
  observacao: string;
  dataCriacao: string;
  dataAlteracao: string | null;
}

export interface NovoPagamento {
  pacienteId: string;
  atendimentoId: string | null;
  valor: number;
  dataVencimento: string;
  statusPagamento: number;
  formaPagamento: number;
  observacao: string;
}

export interface FinanceDashboard {
  ano: number;
  meses: MonthData[];
}

export interface MonthData {
  mes: number;
  nomeMes: string;
  totalEntradas: number;
  statusPagamentos: StatusPagamentos;
  formasPagamento: FormaPagamentoData[];
  receitaPorProfissional: ReceitaProfissional[];
  receitaPorTipoAtendimento: ReceitaTipoAtendimento[];
  entradas?: EntradaFinanceira[];
}

export interface EntradaFinanceira {
  pagamentoId: string;
  pacienteId: string;
  nomePaciente: string;
  atendimentoId: string | null;
  descricaoAtendimento: string | null;
  nomeProfissional: string | null;
  valor: number;
  formaPagamento: string;
  statusPagamento: string;
  dataVencimento: string;
  dataPagamento: string | null;
  observacao: string | null;
}

export interface StatusPagamentos {
  totalPagos: number;
  totalPendentes: number;
  valorPago: number;
  valorPendente: number;
}

export interface FormaPagamentoData {
  formaPagamento: string;
  total: number;
  percentual: number;
}

export interface ReceitaProfissional {
  profissionalId: string;
  nomeProfissional: string;
  totalGerado: number;
}

export interface ReceitaTipoAtendimento {
  tipoAtendimento: string;
  totalGerado: number;
}

export interface FinanceSummary {
  totalRevenue: number;
  pendingPayments: number;
}

export interface Agendamento {
  id: string;
  pacienteId: string;
  nomePaciente: string;
  profissionalId: string;
  nomeProfissional: string;
  dataHoraInicio: string;
  dataHoraFim: string;
  duracaoMinutos: number;
  observacao: string;
  status: string;
  atendimentoId: string | null;
  dataCriacao: string;
  dataAlteracao: string | null;
}

export interface NovoAgendamento {
  pacienteId: string;
  profissionalId: string;
  dataHoraInicio: string;
  dataHoraFim: string;
  observacao: string;
}

export interface Profissional {
  id: string;
  nome: string;
  email: string;
  cro: string;
  clinicaId: string;
  /** Inativo não acessa o sistema, não conta na cobrança e não pode receber agendamentos. */
  ativo: boolean;
}

/** Usuário logado, como devolvido por GET /perfil. */
export interface Perfil {
  id: string;
  nome: string;
  email: string;
  /** Já formatado: "(11) 99999-9999". */
  telefone: string | null;
  perfil: 'profissional' | 'secretaria' | 'superadmin' | '';
  roles: string[];
  /** Só profissional. */
  cro: string | null;
  clinicaId: string | null;
  clinicaNome: string | null;
}

export interface AtualizarPerfilRequest {
  nome: string;
  email: string;
  /** Vazio ou null apaga o telefone. */
  telefone?: string | null;
  /** Só enviar para profissional; vazio é ignorado pelo backend. */
  cro?: string | null;
}

export interface AlterarSenhaRequest {
  senhaAtual: string;
  novaSenha: string;
}

export interface Secretaria {
  id: string;
  nome: string;
  email: string;
  ativo: boolean;
}

export interface ProfissionalRequest {
  nome: string;
  email: string;
  senha?: string;
  cro: string;
  clinicaId: string;
}

export interface FinanceTransaction {
  id: string;
  patientId: string;
  patientName: string;
  amount: number;
  date: string;
  description: string;
  status: 'paid' | 'pending' | 'installments';
}

export const TipoArquivo = {
  Exame: 1,
  RaioX: 2,
  Documento: 3,
  Foto: 4,
  Outros: 5
} as const;

export type TipoArquivoType = typeof TipoArquivo[keyof typeof TipoArquivo];

export interface ArquivoPaciente {
  id: string;
  pacienteId: string;
  clinicaId: string;
  nomeOriginal: string;
  contentType: string;
  tamanhoBytes: number;
  tipo: string; // The API might return the string name
  dataCriacao: string;
}

/* ==================== Planos e Assinatura ==================== */

/** Periodicidade de cobrança. O valor é o número de meses, e é o que se envia à API. */
export const Periodicidade = {
  Mensal: 1,
  Semestral: 6,
  Anual: 12
} as const;

export type Periodicidade = typeof Periodicidade[keyof typeof Periodicidade];

export const PERIODICIDADES: Periodicidade[] = [Periodicidade.Mensal, Periodicidade.Semestral, Periodicidade.Anual];

export const PERIODICIDADE_LABEL: Record<Periodicidade, string> = {
  1: 'Mensal',
  6: 'Semestral',
  12: 'Anual'
};

/** Nome que a API devolve nas respostas ("Mensal", "Semestral", "Anual"). */
export type PeriodicidadeNome = 'Mensal' | 'Semestral' | 'Anual';

/** Converte o texto da API ou um valor de query string (1, 6, 12) em Periodicidade. */
export function parsePeriodicidade(value: string | number | null | undefined): Periodicidade | null {
  if (value === null || value === undefined) return null;
  const byName = (Periodicidade as Record<string, Periodicidade>)[String(value)];
  if (byName) return byName;
  const n = Number(value);
  return PERIODICIDADES.includes(n as Periodicidade) ? (n as Periodicidade) : null;
}

export interface PrecoPeriodicidade {
  periodicidade: PeriodicidadeNome;
  meses: Periodicidade;
  precoPorMes: number;
  valorCobranca: number;
  economiaPercentual: number;
}

export interface Plano {
  id: string;
  nome: string;
  precoMensal: number;
  /** null = ilimitado. */
  limiteProfissionais: number | null;
  /** null = ilimitado. */
  limitePacientes: number | null;
  permiteAutocadastroPaciente: boolean;
  precos: PrecoPeriodicidade[];
}

export type StatusAssinatura = 'TrialAtivo' | 'Ativa' | 'Inadimplente' | 'Cancelada' | 'IsentaPermanente';

export interface Assinatura {
  status: StatusAssinatura;
  /** "OdonTech", ou Básico/Pro/Ultra para clínicas em planos legados. */
  planoNome: string;
  periodicidade: PeriodicidadeNome | null;
  precoPorMes: number | null;
  valorCobranca: number | null;
  trialExpiraEm: string | null;
  proximaCobranca: string | null;
  /** Data em que o acesso termina. Após cancelar, null significa que o acesso já terminou. */
  acessoAte: string | null;
  /** CPF ou CNPJ usado na cobrança. */
  documento: string | null;
  /** Falta o documento. Durante o trial é só um aviso. */
  documentoPendente: boolean;
  /** O trial acabou e a cobrança só não foi gerada porque falta o documento. */
  aguardandoDocumento: boolean;
  /** A clínica está sem acesso agora, por qualquer motivo. */
  bloqueada: boolean;
  profissionaisAtivos: number;
  /** null em planos legados: nesse caso não há linha de profissionais. */
  profissionaisInclusos: number | null;
  profissionaisExtras: number;
  precoProfissionalExtra: number;
  valorMensalProfissionaisExtras: number;
}

export interface DocumentoCobrancaResponse {
  documento: string;
  status: StatusAssinatura;
  /** Preenchido quando o trial já tinha acabado e a cobrança foi criada agora. */
  paymentLink: string | null;
}

/** Códigos de erro da API tratados de forma específica no front. */
export const CODIGO_ERRO = {
  CroPendente: 'CRO_PENDENTE',
  DocumentoPendente: 'DOCUMENTO_PENDENTE'
} as const;

/* ==================== Clínica ==================== */

/** GET /clinica/{id} e resposta de PUT /clinica. Os campos de endereço vêm null quando não informados. */
export interface Clinica {
  id: string;
  nome: string;
  logradouro: string | null;
  numero: number | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
  cep: string | null;
  /** CPF ou CNPJ, o que tiver sido informado, ou null. Só muda pelo onboarding ou por /Assinaturas/documento. */
  cnpj: string | null;
  telefone: string | null;
}

/**
 * Corpo de PUT /clinica. O endereço é opcional, mas se algum campo for enviado,
 * todos passam a ser obrigatórios (exceto complemento).
 */
export interface AtualizarClinicaRequest {
  nome: string;
  telefone: string;
  logradouro: string | null;
  numero: number | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
  cep: string | null;
}

/* ==================== Onboarding ==================== */

/** As chaves não mudam; título e descrição podem mudar no back. */
export type OnboardingEtapaChave =
  | 'dados-clinica'
  | 'documentos'
  | 'equipe'
  | 'primeiro-paciente'
  | 'primeiro-agendamento';

export interface OnboardingEtapa {
  chave: OnboardingEtapaChave | string;
  ordem: number;
  titulo: string;
  descricao: string;
  obrigatoria: boolean;
  concluida: boolean;
  pendencias: string[];
}

export interface OnboardingStatus {
  concluido: boolean;
  concluidoEm: string | null;
  etapasConcluidas: number;
  totalEtapas: number;
  percentual: number;
  obrigatoriasConcluidas: boolean;
  /** null quando a clínica não está mais no trial. */
  trialExpiraEm: string | null;
  diasRestantesTrial: number | null;
  etapas: OnboardingEtapa[];
}

/** PUT /onboarding/dados-clinica: dados da clínica + configurações num envio só. */
export interface OnboardingDadosClinicaRequest extends AtualizarClinicaRequest {
  profissionaisSoPodemVerSeusAtendimentos: boolean;
}

/** PUT /onboarding/documentos: CPF/CNPJ da clínica e CRO do profissional logado. */
export interface OnboardingDocumentosRequest {
  documento: string;
  cro: string;
}

/** Resposta de PUT /onboarding/documentos. */
export interface OnboardingDocumentosResponse extends Partial<OnboardingStatus> {
  /** Só vem preenchido quando o trial já tinha acabado: a cobrança foi criada na hora. */
  paymentLink?: string | null;
}

/* ==================== Dashboard (GET /dashboard) ==================== */
/* Todas as datas vêm no horário de Brasília, sem fuso ("2026-12-02T10:00:00"): exibir como estão. */

export type StatusAgendamentoDashboard =
  | 'Agendado' | 'Confirmado' | 'EmAtendimento' | 'Realizado' | 'Falta' | 'Cancelado';

export interface DashboardAgendamento {
  id: string;
  inicio: string;
  fim: string;
  status: StatusAgendamentoDashboard | string;
  pacienteId: string;
  pacienteNome: string;
  pacienteTelefone: string | null;
  profissionalId: string;
  profissionalNome: string;
}

export interface DashboardEscopo {
  /** "profissional": agenda, retorno, financeiro e indicadores são só do profissional logado. */
  tipo: 'clinica' | 'profissional' | string;
  profissionalId: string | null;
  profissionalNome: string | null;
}

export interface DashboardHoje {
  data: string;
  total: number;
  porStatus: {
    agendados: number;
    confirmados: number;
    emAtendimento: number;
    realizados: number;
    faltas: number;
    cancelados: number;
  };
  proximo: DashboardAgendamento | null;
  /** Ordenados por horário. */
  agendamentos: DashboardAgendamento[];
}

export interface DashboardDia {
  data: string;
  total: number;
}

export interface DashboardProximosDias {
  /** Sempre 7 dias, a partir de amanhã, inclusive com total 0. */
  dias: DashboardDia[];
  /** Agendamentos de amanhã com status "Agendado". */
  amanhaNaoConfirmados: DashboardAgendamento[];
}

export interface DashboardAniversariante {
  pacienteId: string;
  nome: string;
  telefone: string | null;
  dataAniversario: string;
  /** Idade que completa. */
  idade: number;
  hoje: boolean;
}

export interface DashboardPacienteRetorno {
  pacienteId: string;
  nome: string;
  telefone: string | null;
  ultimoAtendimento: string;
  mesesDesdeUltimoAtendimento: number;
}

export interface DashboardPacientes {
  total: number;
  novosMes: number;
  novosMesAnterior: number;
  aniversariantes: DashboardAniversariante[];
  retorno: {
    mesesSemAtendimento: number;
    /** Total real; a lista traz no máximo 10. */
    total: number;
    pacientes: DashboardPacienteRetorno[];
  };
}

/** Atendimento do mês atual em que a soma dos pagamentos "Pago" é menor que o valor do atendimento. */
export interface DashboardAtendimentoDevendo {
  atendimentoId: string;
  dataAtendimento: string;
  descricao: string;
  pacienteId: string;
  pacienteNome: string;
  pacienteTelefone: string | null;
  profissionalNome: string;
  valorAtendimento: number;
  valorPago: number;
  valorDevido: number;
}

export interface DashboardFinanceiro {
  recebidoMes: number;
  recebidoMesAnterior: number;
  /** null quando o mês anterior foi zero. */
  variacaoPercentual: number | null;
  aReceber30Dias: number;
  /** Atendimentos do mês atual (não cancelados, valor > 0) ainda não quitados. */
  devendo: {
    /** Total real; a lista traz no máximo 10. */
    quantidade: number;
    /** Soma do que falta pagar. */
    valor: number;
    /** Do atendimento mais antigo para o mais novo. */
    atendimentos: DashboardAtendimentoDevendo[];
  };
}

export interface DashboardIndicadores {
  periodoDias: number;
  agendamentosNoPeriodo: number;
  faltas: number;
  cancelamentos: number;
  /** Em %, de 0 a 100. */
  taxaFaltas: number;
  /** Em %, de 0 a 100. */
  taxaCancelamentos: number;
  atendimentosEmAberto: number;
  pacientesSemAnamnese: number;
}

export type DashboardSeveridade = 'critico' | 'aviso' | 'info';

export interface DashboardAlerta {
  /** Novos tipos podem surgir: tipo desconhecido mostra só a mensagem. */
  tipo: string;
  severidade: DashboardSeveridade | string;
  /** Texto pronto, em português. */
  mensagem: string;
}

export interface Dashboard {
  /** "Agora" da tela, no horário de Brasília. */
  geradoEm: string;
  escopo: DashboardEscopo;
  hoje: DashboardHoje;
  proximosDias: DashboardProximosDias;
  pacientes: DashboardPacientes;
  /** null para a secretária: o bloco financeiro não é renderizado. */
  financeiro: DashboardFinanceiro | null;
  indicadores: DashboardIndicadores;
  /** Já ordenados: crítico → aviso → info. */
  alertas: DashboardAlerta[];
}

/** Aviso do sistema para os usuários da clínica. A leitura é por usuário. */
export interface Novidade {
  id: string;
  titulo: string;
  /** Texto simples, com quebras de linha. */
  conteudo: string;
  /** Sem fuso ("2026-12-04T10:00:00"). */
  publicadaEm: string;
  visualizada: boolean;
  visualizadaEm: string | null;
}
