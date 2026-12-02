import type { OrigemPreGuia, StatusPreGuia } from '../filaPreGuias/types';

/**
 * Tipos do contrato do detalhe da pre-guia do Setor de Guias (T4-BE1 a T4-BE6).
 */

export interface BeneficiarioDetalhe {
  nome: string;
  cpf?: string | null; // T17-FE: CPF do beneficiário
  precCp: string;
  faixaEtaria: string;
}

/**
 * Dependente que é o paciente da pré-guia (dados próprios, não os do titular). Vem nulo/ausente quando o paciente
 * é o próprio titular. `tipo`: MAIOR, MENOR_TITULAR ou MENOR_RESPONSAVEL.
 */
export interface DependenteDetalhe {
  nome: string;
  cpf?: string | null;
  precCp: string;
  faixaEtaria: string;
  vinculo?: string | null;
  tipo?: string | null;
}

export interface ProcedimentoDetalhe {
  codigoTuss: string;
  nome: string;
}

export interface MedicoCriador {
  patente: string;
  nome: string;
  crm: string;
  /** Prec CP do medico, so digitos (T17-BE1); nulo ou vazio mostra "—". */
  precCp?: string | null;
}

export interface EncaminhamentoDetalhe {
  nome: string;
  tipo: string;
  tamanhoBytes: number;
}

/** Exame da Guia conferido pelo Setor de Guias (T22-BE1). */
export interface ExameGuia {
  codDgp: string;
  descricao: string;
  quantidade: number;
}

/** T21-BE1: exame lido do PDF (examesNaGuia): codigo, descricao e quantidade (null quando nao foi lida). */
export interface ExameLidoNaGuia {
  codigo: string;
  descricao: string | null;
  quantidade: number | null;
}

/** Exame que abre uma linha da tabela: lido do PDF ou gravado no rascunho. */
export type ExameParaLinha = Omit<ExameGuia, 'quantidade'> & { quantidade: number | null };

export interface GuiaRascunhoDetalhe {
  numero: string;
  nomeArquivo: string;
  /** Na ordem gravada; vazia quando o rascunho e anterior aos exames (T22-BE1). */
  exames: ExameGuia[];
  /**
   * Validade (yyyy-mm-dd) gravada no rascunho (T16-BE2). Ausente ou nula em rascunho anterior a ela; a UG e a
   * UG Origem nao sao gravadas, entao nao voltam aqui.
   */
  validadeAte?: string | null;
}

/** Contrato T4-BE1: GET /setor-guias/pre-guias/{id} */
export interface DetalhePreGuia {
  id: number;
  numero: string;
  status: StatusPreGuia;
  origem: OrigemPreGuia;
  /** Sempre o titular. Quando a pré-guia é de um dependente, os dados dele vêm em `dependente`. */
  beneficiario: BeneficiarioDetalhe;
  dependente?: DependenteDetalhe | null;
  ocsNome: string;
  procedimentos: ProcedimentoDetalhe[];
  medicoCriador: MedicoCriador | null;
  encaminhamento: EncaminhamentoDetalhe | null;
  guiaRascunho: GuiaRascunhoDetalhe | null;
  guiaConcluida: boolean;
}

export interface AberturaResposta {
  status: StatusPreGuia;
}

export interface CorrecaoResposta {
  status: StatusPreGuia;
  dataDecisao: string;
}

export interface GuiaRascunhoResposta {
  numero: string;
  nomeArquivo: string;
}

export interface GuiaConcluidaResposta {
  guiaId: number;
  numero: string;
  validadeAte: string;
  assinaturasPendentes: string[];
}

/**
 * Contrato T11-BE1, estendido pela T21-BE1 e T16-BE1: POST /setor-guias/extrair-numero-guia. Nao grava nada.
 * `ug`, `ugOrigem` e `validadeAte` (yyyy-mm-dd) vem nulos quando o PDF nao os traz (nao e erro).
 * T21-BE1: `precCpLido` (so digitos, ou null quando nao foi lido) e `precCpConfere` (true/false, ou null quando
 * o Prec CP nao foi lido ou a pre-guia nao tem Prec CP cadastrado; sem preGuiaId a comparacao nao e feita).
 */
export interface ExtracaoNumeroGuia {
  numeroGuia: string;
  /** T21-BE1: exames lidos do quadro Procedimentos (lista vazia se nada foi lido). */
  examesNaGuia?: ExameLidoNaGuia[];
  ug?: string | null;
  ugOrigem?: string | null;
  validadeAte?: string | null;
  precCpLido?: string | null;
  precCpConfere?: boolean | null;
  /** T30-BE4: nome do paciente da pré-guia (o dependente, quando houver). */
  pacienteNome?: string | null;
  /** T30-BE4: Prec CP esperado (o do dependente quando a pré-guia tem dependente). */
  precCpPaciente?: string | null;
  /** T30-BE4: o paciente da pré-guia é um dependente. */
  pacienteDependente?: boolean | null;
}

/** Paciente da pré-guia segundo a leitura (T30-BE4): quem é e qual Prec CP a Guia deve ter. */
export interface PacienteDaLeitura {
  dependente: boolean;
  nome: string | null;
  precCp: string | null;
}

/** O que a tela guarda depois de ler o PDF (ou de uma leitura que falhou: tudo vazio). */
export interface LeituraDaGuia {
  numero: string;
  exames: ExameParaLinha[];
  ug: string;
  /** UG Origem lida do PDF: nao tem campo na tela e nao e editavel. Nula se nao foi lida. */
  ugOrigem: string | null;
  /** yyyy-mm-dd; nula se nao foi lida. */
  validadeAte: string | null;
  /** Prec CP do paciente lido do PDF (T21-BE1); null quando nao foi lido. Ausente quando a leitura falhou (429/500). */
  precCpLido?: string | null;
  /** Resultado da conferencia do Prec CP (T21-BE1): true/false, ou null quando nao foi lido. Ausente quando a leitura falhou. */
  precCpConfere?: boolean | null;
  /** Paciente da pré-guia (T30-BE4); ausente quando a leitura falhou ou o servidor não informou. */
  paciente?: PacienteDaLeitura | null;
}

/**
 * Conferencia enviada no PUT do rascunho (T16-BE2). `ug` e `ugOrigem` servem so para o servidor conferir
 * e nao sao gravados; `validadeAte` (yyyy-mm-dd) e gravada.
 */
export interface ConferenciaGuia {
  ug: string;
  ugOrigem: string;
  validadeAte: string;
}

export interface PreGuiaSetorApi {
  detalhar(id: number): Promise<DetalhePreGuia>;
  abrir(id: number): Promise<AberturaResposta>;
  requererCorrecao(id: number, observacao: string): Promise<CorrecaoResposta>;
  extrairNumeroGuia(pdf: File, preGuiaId?: number): Promise<ExtracaoNumeroGuia>;
  anexarGuia(
    id: number,
    numeroGuia: string,
    pdf: File,
    exames: ExameGuia[],
    conferencia: ConferenciaGuia,
  ): Promise<GuiaRascunhoResposta>;
  concluirGuia(id: number): Promise<GuiaConcluidaResposta>;
  buscarEncaminhamento(id: number): Promise<Blob>;
}
