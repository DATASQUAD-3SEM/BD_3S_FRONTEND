/**
 * Tipos do contrato de Guias da recepcao (T6-BE1 e T6-BE2).
 */

export interface GuiaRecepcao {
  guiaId: number
  numero: string
  /** Sempre o titular. */
  beneficiarioNome: string
  /** Prec CP do titular. */
  precCp: string
  ocsNome: string
  validadeAte: string
  /** Quem fará o exame: o dependente quando houver, senão o titular. */
  pacienteNome?: string
  /** Prec CP do paciente (do dependente, quando houver). */
  pacientePrecCp?: string | null
  /** O paciente da Guia é um dependente. */
  pacienteDependente?: boolean
}

export type ModoPdfGuia = 'visualizar' | 'imprimir' | 'baixar'

export interface GuiasRecepcaoApi {
  buscar(busca: string): Promise<GuiaRecepcao[]>
  obterPdf(guiaId: number, modo: ModoPdfGuia): Promise<Blob>
}
