import type { OrigemPreGuia, StatusPreGuia } from '../../shared/types/domain';

/**
 * Tipos do contrato da fila de pre-guias (T3-BE1).
 */

export type { OrigemPreGuia, StatusPreGuia };

export interface ItemFila {
  id: number;
  numero: string;
  /** Sempre o titular. */
  beneficiarioNome: string;
  /** Quem fará o exame: o dependente quando houver, senão o titular. */
  pacienteNome?: string;
  /** O paciente da pré-guia é um dependente. */
  pacienteDependente?: boolean;
  ocsNome: string;
  origem: OrigemPreGuia;
  dataCriacao: string;
  status: StatusPreGuia;
}

export interface PaginaFila {
  total: number;
  pagina: number;
  tamanho: number;
  itens: ItemFila[];
}

export interface ConsultaFila {
  busca?: string;
  status?: StatusPreGuia | '';
  page?: number;
  size?: number;
}

export interface FilaPreGuiasApi {
  listar(consulta?: ConsultaFila): Promise<PaginaFila>;
}
