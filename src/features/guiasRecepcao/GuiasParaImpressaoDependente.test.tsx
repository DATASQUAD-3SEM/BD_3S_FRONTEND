import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom/vitest'
import GuiasParaImpressaoPage from './GuiasParaImpressaoPage'
import { guiasRecepcaoMockApi } from './api.mock'
import type { GuiaRecepcao, GuiasRecepcaoApi } from './types'

/**
 * Guias para impressão da Recepção com Guia de dependente: a linha mostra o dependente (paciente) e o Prec CP dele,
 * e a busca pelo nome ou pelo Prec CP do dependente chega à API como qualquer outro termo.
 */

const GUIA_DEPENDENTE: GuiaRecepcao = {
  guiaId: 3,
  numero: '202610809',
  beneficiarioNome: 'Marta Souza Lima',
  precCp: '45810020001',
  ocsNome: 'Hospital Exemplo',
  validadeAte: '2026-12-05',
  pacienteNome: 'Miguel Souza Lima',
  pacientePrecCp: '45810020002',
  pacienteDependente: true,
}

const GUIA_TITULAR: GuiaRecepcao = {
  guiaId: 1,
  numero: '202610701',
  beneficiarioNome: 'Antonio Carlos Ferreira',
  precCp: '45872213300',
  ocsNome: 'Laboratório Exemplo',
  validadeAte: '2026-12-01',
  pacienteNome: 'Antonio Carlos Ferreira',
  pacientePrecCp: '45872213300',
  pacienteDependente: false,
}

function criarApi(guias: GuiaRecepcao[]): GuiasRecepcaoApi {
  return {
    buscar: vi.fn(async () => guias),
    obterPdf: vi.fn(async () => new Blob(['%PDF'], { type: 'application/pdf' })),
  }
}

async function buscarPor(termo: string, api: GuiasRecepcaoApi) {
  const usuario = userEvent.setup()
  render(<GuiasParaImpressaoPage api={api} />)
  await usuario.type(screen.getByLabelText('Nome do beneficiário, Prec CP ou número da Guia'), termo)
  await usuario.click(screen.getByRole('button', { name: 'Buscar' }))
  await screen.findByRole('table')
}

describe('Recepção · Guia de dependente', () => {
  it('mostra o paciente dependente e o Prec CP dele na linha', async () => {
    await buscarPor('458100200-02', criarApi([GUIA_DEPENDENTE]))

    const linha = within(screen.getByText('202610809').closest('tr') as HTMLElement)
    expect(linha.getByText('Paciente: Miguel Souza Lima (dependente)')).toBeInTheDocument()
    expect(linha.getByText('Dependente: 458100200-02')).toBeInTheDocument()
  })

  it('continua mostrando o titular e o Prec CP dele', async () => {
    await buscarPor('458100200-02', criarApi([GUIA_DEPENDENTE]))

    const linha = within(screen.getByText('202610809').closest('tr') as HTMLElement)
    expect(linha.getByText(/Marta Souza Lima/)).toBeInTheDocument()
    expect(linha.getByText(/458100200-01/)).toBeInTheDocument()
  })

  it('Guia do titular: não mostra linhas de paciente nem de dependente', async () => {
    await buscarPor('antonio', criarApi([GUIA_TITULAR]))

    expect(screen.queryByText(/Paciente:/)).not.toBeInTheDocument()
    expect(screen.queryByText(/Dependente:/)).not.toBeInTheDocument()
    expect(screen.getByText('458722133-00')).toBeInTheDocument()
  })

  it('resposta sem os campos novos (servidor antigo): a tabela aparece como antes', async () => {
    const antiga: GuiaRecepcao = {
      guiaId: 2,
      numero: '202610655',
      beneficiarioNome: 'Antonio Carlos Ferreira',
      precCp: '45872213300',
      ocsNome: 'Laboratório Exemplo',
      validadeAte: '2026-11-20',
    }
    await buscarPor('antonio', criarApi([antiga]))

    expect(screen.getByText('202610655')).toBeInTheDocument()
    expect(screen.queryByText(/Paciente:/)).not.toBeInTheDocument()
  })

  it('o Prec CP do dependente digitado é enviado à busca como o usuário digitou', async () => {
    const api = criarApi([GUIA_DEPENDENTE])
    await buscarPor('458100200-02', api)

    expect(api.buscar).toHaveBeenCalledWith('458100200-02')
  })

  it('o nome do dependente digitado é enviado à busca como o usuário digitou', async () => {
    const api = criarApi([GUIA_DEPENDENTE])
    await buscarPor('Miguel', api)

    expect(api.buscar).toHaveBeenCalledWith('Miguel')
    expect(screen.getByText('Paciente: Miguel Souza Lima (dependente)')).toBeInTheDocument()
  })

  it('mock: a busca pelo Prec CP do dependente acha a Guia dele e não a do titular de outra família', async () => {
    const achadas = await guiasRecepcaoMockApi.buscar('45810020002')

    expect(achadas.map((g) => g.numero)).toEqual(['202610809'])
  })

  it('mock: a busca pelo nome do dependente acha a Guia dele, sem acento e sem diferenciar caixa', async () => {
    const achadas = await guiasRecepcaoMockApi.buscar('MIGUEL')

    expect(achadas.map((g) => g.numero)).toEqual(['202610809'])
  })
})
