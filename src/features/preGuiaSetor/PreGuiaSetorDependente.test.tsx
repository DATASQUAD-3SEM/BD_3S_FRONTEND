import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';
import PreGuiaSetorPage from './PreGuiaSetorPage';
import { criarMockPreGuiaSetor } from './api.mock';
import type { DependenteDetalhe, PreGuiaSetorApi } from './types';

/**
 * Pré-guia de dependente vista pelo Setor de Guias: o card "Dados" mostra o dependente (paciente) e o titular, e a
 * conferência do Prec CP usa o Prec CP do dependente. A pré-guia 0411 (id 11) é do titular Marta Souza Lima.
 */

beforeAll(() => {
  URL.createObjectURL = vi.fn(() => 'blob:teste');
  URL.revokeObjectURL = vi.fn();
});

const miguel: DependenteDetalhe = {
  nome: 'Miguel Souza Lima',
  cpf: '39053344705',
  precCp: '45810020002',
  faixaEtaria: 'Menor de 18',
  vinculo: 'Filho',
  tipo: 'MENOR_TITULAR',
};

/** O mock de sempre, devolvendo a pré-guia com o dependente (ou sem, para o caso do titular). */
function apiComDependente(dependente: DependenteDetalhe | null): PreGuiaSetorApi {
  const base = criarMockPreGuiaSetor({ atrasoMs: 0 });
  return {
    ...base,
    detalhar: async (id) => ({ ...(await base.detalhar(id)), dependente }),
  };
}

const abrir = async (api: PreGuiaSetorApi) => {
  render(<PreGuiaSetorPage id={11} api={api} />);
  await screen.findByRole('button', { name: 'Concluir' });
};

describe('Setor de Guias · pré-guia de dependente', () => {
  it('mostra os dados do dependente (nome, vínculo, CPF, Prec CP e faixa etária)', async () => {
    await abrir(apiComDependente(miguel));

    const dependente = within(screen.getByLabelText('Dados do dependente'));
    expect(dependente.getByText('Miguel Souza Lima')).toBeInTheDocument();
    expect(dependente.getByText('Filho')).toBeInTheDocument();
    expect(dependente.getByText('390.533.447-05')).toBeInTheDocument();
    expect(dependente.getByText('458100200-02')).toBeInTheDocument();
    expect(dependente.getByText('Menor de 18')).toBeInTheDocument();
  });

  it('continua mostrando o titular, em um bloco separado do dependente', async () => {
    await abrir(apiComDependente(miguel));

    const titular = within(screen.getByLabelText('Dados do titular'));
    expect(titular.getByText('Marta Souza Lima')).toBeInTheDocument();
    expect(titular.getByText('529.982.247-25')).toBeInTheDocument();
    expect(titular.getByText('458100200-01')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Paciente (dependente)' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Titular' })).toBeInTheDocument();
  });

  it('pré-guia do titular: não mostra bloco de dependente', async () => {
    await abrir(apiComDependente(null));

    expect(screen.queryByLabelText('Dados do dependente')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Paciente (dependente)' })).not.toBeInTheDocument();
    expect(screen.getByText('Marta Souza Lima')).toBeInTheDocument();
  });

  it('API sem o campo dependente (resposta antiga): abre como pré-guia do titular', async () => {
    const base = criarMockPreGuiaSetor({ atrasoMs: 0 });
    await abrir(base);

    expect(screen.queryByLabelText('Dados do dependente')).not.toBeInTheDocument();
    expect(screen.getByText('Marta Souza Lima')).toBeInTheDocument();
  });

  it('dependente sem CPF ou vínculo cadastrado: mostra travessão, sem quebrar a tela', async () => {
    await abrir(apiComDependente({ ...miguel, cpf: null, vinculo: null }));

    const dependente = within(screen.getByLabelText('Dados do dependente'));
    expect(dependente.getAllByText('—')).toHaveLength(2);
  });

  it('o Prec CP da pré-guia usado na conferência é o do dependente, e não o do titular', async () => {
    const usuario = userEvent.setup();
    const api = apiComDependente(miguel);
    // Servidor que só informa que não confere (sem os campos de paciente da T30-BE4): a tela usa o Prec CP que tem
    const extrair = api.extrairNumeroGuia.bind(api);
    api.extrairNumeroGuia = async (pdf, preGuiaId) => ({
      ...(await extrair(pdf, preGuiaId)),
      precCpLido: '45810020001',
      precCpConfere: false,
    });
    await abrir(api);

    await usuario.upload(
      screen.getByLabelText('Escolher PDF da Guia'),
      new File(['%PDF-1.4'], 'guia-ok.pdf', { type: 'application/pdf' }),
    );
    await screen.findByText('PDF anexado');

    expect(screen.getByRole('alert')).toHaveTextContent('diferente do Prec CP da pré-guia (45810020002)');
  });
});
