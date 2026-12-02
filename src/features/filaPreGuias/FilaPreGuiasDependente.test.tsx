import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import FilaPreGuiasPage from './FilaPreGuiasPage';
import type { ItemFila, PaginaFila } from './types';
import { filaMock } from './api.mock';

/**
 * Fila de pré-guias do Setor de Guias com pré-guia de dependente: a linha mostra o paciente dependente abaixo do
 * nome do titular; a pré-guia do titular e a resposta sem os campos novos ficam como antes.
 */

const base: ItemFila = filaMock[0];

const doDependente: ItemFila = {
  ...base,
  id: 901,
  numero: '0901',
  beneficiarioNome: 'Marta Souza Lima',
  pacienteNome: 'Miguel Souza Lima',
  pacienteDependente: true,
};

const doTitular: ItemFila = {
  ...base,
  id: 902,
  numero: '0902',
  beneficiarioNome: 'Antonio Carlos Ferreira',
  pacienteNome: 'Antonio Carlos Ferreira',
  pacienteDependente: false,
};

const antiga: ItemFila = {
  ...base,
  id: 903,
  numero: '0903',
  beneficiarioNome: 'Helena Prado',
  pacienteNome: undefined,
  pacienteDependente: undefined,
};

function criarApi(itens: ItemFila[]) {
  const resposta: PaginaFila = { total: itens.length, pagina: 0, tamanho: 10, itens };
  return { listar: vi.fn().mockResolvedValue(resposta) };
}

const linhaDe = (numero: string): HTMLTableRowElement => {
  const el = screen.getByText(numero).closest('tr');
  if (!el) throw new Error(`Linha não encontrada para "${numero}"`);
  return el;
};

describe('Fila de pré-guias · paciente dependente', () => {
  it('pré-guia de dependente mostra o paciente abaixo do nome do titular', async () => {
    render(<FilaPreGuiasPage api={criarApi([doDependente])} />);
    await screen.findByText('0901');

    const linha = within(linhaDe('0901'));
    expect(linha.getByText(/Marta Souza Lima/)).toBeInTheDocument();
    expect(linha.getByText('Paciente: Miguel Souza Lima (dependente)')).toBeInTheDocument();
  });

  it('pré-guia do titular não mostra a linha de paciente', async () => {
    render(<FilaPreGuiasPage api={criarApi([doTitular])} />);
    await screen.findByText('0902');

    expect(within(linhaDe('0902')).getByText('Antonio Carlos Ferreira')).toBeInTheDocument();
    expect(screen.queryByText(/Paciente:/)).not.toBeInTheDocument();
  });

  it('resposta sem os campos novos (servidor antigo) não quebra a tela', async () => {
    render(<FilaPreGuiasPage api={criarApi([antiga])} />);
    await screen.findByText('0903');

    expect(within(linhaDe('0903')).getByText('Helena Prado')).toBeInTheDocument();
    expect(screen.queryByText(/Paciente:/)).not.toBeInTheDocument();
  });

  it('fila mista: só a linha do dependente mostra o paciente', async () => {
    render(<FilaPreGuiasPage api={criarApi([doDependente, doTitular])} />);
    await screen.findByText('0901');

    expect(screen.getAllByText(/Paciente:/)).toHaveLength(1);
    expect(within(linhaDe('0901')).getByText(/Paciente:/)).toBeInTheDocument();
    expect(within(linhaDe('0902')).queryByText(/Paciente:/)).not.toBeInTheDocument();
  });
});
