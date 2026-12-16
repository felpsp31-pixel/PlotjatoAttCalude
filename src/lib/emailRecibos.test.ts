import { describe, it, expect } from 'vitest';
import { montarEmailRecibos, separarEmails, vencimentoDoMes } from './emailRecibos';
import { nomeArquivoDemonstrativo, resumoServicos } from './demonstrativoPdf';

describe('e-mail dos recibos', () => {
  it('separa vários e-mails do cadastro e ignora inválidos', () => {
    expect(separarEmails('fin@alfa.com; obra@alfa.com.br , x@')).toEqual(['fin@alfa.com', 'obra@alfa.com.br']);
    expect(separarEmails(undefined)).toEqual([]);
  });
  it('vencimento dia 10 do mês seguinte, com virada de ano', () => {
    expect(vencimentoDoMes('2026-11')).toBe('10/12/2026');
    expect(vencimentoDoMes('2026-12')).toBe('10/01/2027');
  });
  it('monta assunto, corpo e link do Gmail', () => {
    const e = montarEmailRecibos({ cliente: 'Alfa', emails: ['a@b.com', 'c@d.com'], mesRotulo: 'Novembro de 2026', ym: '2026-11',
      quantidade: 3, total: 150, aPagar: 100, empresa: 'Plotjato' });
    expect(e.assunto).toBe('Recibos de Novembro de 2026 — Plotjato');
    expect(e.corpo).toContain('3 recibos');
    expect(e.corpo).toContain('Valor a pagar');
    expect(e.corpo).toContain('Vencimento: 10/12/2026');
    const u = new URL(e.linkGmail);
    expect(u.hostname).toBe('mail.google.com');
    expect(u.searchParams.get('to')).toBe('a@b.com,c@d.com');
    expect(u.searchParams.get('body')).toBe(e.corpo);
  });
  it('tudo pago: sem vencimento', () => {
    const e = montarEmailRecibos({ cliente: 'A', emails: [], mesRotulo: 'x', ym: '2026-11', quantidade: 1, total: 10, aPagar: 0, empresa: '' });
    expect(e.corpo).toContain('já estão pagos');
    expect(e.corpo).not.toContain('Vencimento');
  });
  it('resumo de serviços e nome do arquivo', () => {
    expect(resumoServicos([{ description: 'Plotagem A1', quantity: 12 }, { description: ' ' }, { description: 'Placa' }])).toBe('12× Plotagem A1; 1× Placa');
    expect(nomeArquivoDemonstrativo('Ábaco / Arquitetura', '2026-11')).toBe('Recibos Abaco Arquitetura 2026-11.pdf');
  });
});
