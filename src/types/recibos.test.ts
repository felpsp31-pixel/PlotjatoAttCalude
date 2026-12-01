import { describe, it, expect } from 'vitest';
import { porMaisRecente, type Recibo } from './recibos';

const r = (number: string, date: string, createdAt?: string): Recibo =>
  ({ id: number, number, date, createdAt, clienteId: '', solicitanteId: '', obraId: '', lines: [], total: 0 });

describe('porMaisRecente', () => {
  it('número reaproveitado (baixo) emitido depois aparece primeiro', () => {
    const lista = [r('0542', '2026-11-17', '2026-11-17T20:00:00Z'), r('0016', '2026-11-18', '2026-11-18T12:00:00Z'), r('0017', '2026-11-30', '2026-11-30T12:00:00Z')];
    expect([...lista].sort(porMaisRecente).map(x => x.number)).toEqual(['0017', '0016', '0542']);
  });
  it('mesmo dia: vale a hora de gravação', () => {
    const lista = [r('0020', '2026-11-18', '2026-11-18T09:00:00Z'), r('0019', '2026-11-18', '2026-11-18T15:00:00Z')];
    expect([...lista].sort(porMaisRecente).map(x => x.number)).toEqual(['0019', '0020']);
  });
  it('sem hora (dados antigos): desempata pelo número', () => {
    expect([r('0003', '2026-11-18'), r('0005', '2026-11-18')].sort(porMaisRecente).map(x => x.number)).toEqual(['0005', '0003']);
  });
});
