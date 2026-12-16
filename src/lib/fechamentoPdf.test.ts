import { describe, it, expect } from 'vitest';
import { calcularPrevia, mesBR } from './previaFechamento';
import { gerarFechamentoPdf, resumoGeral } from './fechamentoPdf';
import { mesAnterior } from '@/components/FechamentoPdfButton';

const nomes = new Map([['z', 'Zeta Engenharia'], ['a', 'alfa Construtora'], ['b', 'Ábaco Obras']]);
const recibos = [
  { cliente_id: 'z', cliente_avulso: null, total: 100, is_pago: false },
  { cliente_id: 'a', cliente_avulso: null, total: 50, is_pago: true },
  { cliente_id: 'a', cliente_avulso: null, total: 25.5, is_pago: false },
  { cliente_id: 'b', cliente_avulso: null, total: 10, is_pago: false },
  { cliente_id: null, cliente_avulso: 'João', total: 30, is_pago: true },
  { cliente_id: null, cliente_avulso: 'Maria', total: 19.9, is_pago: true },
  { cliente_id: null, cliente_avulso: 'João', total: 5, is_pago: true },
];

describe('fechamento mensal', () => {
  const previa = calcularPrevia(recibos, nomes);

  it('clientes faturados em ordem alfabética, com total e pago no ato', () => {
    expect(previa.clientes.map(c => [c.nome, c.recibos, c.total, c.pago])).toEqual([
      ['Ábaco Obras', 1, 10, 0],
      ['alfa Construtora', 2, 75.5, 50],
      ['Zeta Engenharia', 1, 100, 0],
    ]);
  });

  it('faturamento geral separa Faturado e Avulso', () => {
    expect(resumoGeral(previa)).toEqual({
      faturado: { recibos: 4, total: 185.5 },
      avulso: { recibos: 3, total: 54.9 },
      geral: { recibos: 7, total: 240.4 },
    });
  });

  it('mês: intervalo, rótulo e mês anterior (virada de ano)', () => {
    expect(mesBR('2026-11')).toMatchObject({ inicio: '2026-11-01', fim: '2026-11-30', rotuloLongo: 'Novembro de 2026' });
    expect(mesBR('2028-02').fim).toBe('2028-02-29');
    expect(mesAnterior('2026-12-16')).toBe('2026-11');
    expect(mesAnterior('2027-01-05')).toBe('2026-12');
    expect(() => mesBR('')).toThrow();
  });

  it('gera PDF de 2 páginas: clientes e faturamento geral, sem nomes de avulsos', async () => {
    const doc = await gerarFechamentoPdf({
      previa, mesRotulo: 'Novembro de 2026', empresa: 'Plotjato',
      documentos: new Map([['a', '12.345.678/0001-90']]),
    });
    expect(doc.getNumberOfPages()).toBe(2);
    const bruto = new TextDecoder('latin1').decode(doc.output('arraybuffer'));
    expect(bruto).toContain('Zeta Engenharia');
    expect(bruto).toContain('Faturamento geral do m');
    expect(bruto).not.toContain('Maria');
    expect(bruto).not.toContain('Jo\\343o');
  });
});

describe('situação do cliente no fechamento', () => {
  it('com lançamentos: pago só se todos pagos', async () => {
    const { situacaoCliente } = await import('./fechamentoPdf');
    expect(situacaoCliente({ total: 100, pago: 0 }, [{ status: 'paid' }, { status: 'paid' }])).toBe('Pago');
    expect(situacaoCliente({ total: 100, pago: 100 }, [{ status: 'paid' }, { status: 'open' }])).toBe('Em aberto');
    expect(situacaoCliente({ total: 100, pago: 0 }, [{ status: 'overdue' }])).toBe('Em aberto');
  });
  it('mês ainda não fechado: vale o pago no ato', async () => {
    const { situacaoCliente } = await import('./fechamentoPdf');
    expect(situacaoCliente({ total: 75.5, pago: 75.5 }, [])).toBe('Pago');
    expect(situacaoCliente({ total: 75.5, pago: 50 }, [])).toBe('Em aberto');
  });
});
