import { describe, it, expect } from 'vitest';
import { natalAtivo, emDezembro } from './natal';

const dez = new Date('2026-12-15T15:00:00Z');
const nov = new Date('2026-11-30T15:00:00Z');

describe('tema natalino', () => {
  it('liga sozinho em dezembro e desliga fora dele', () => {
    expect(natalAtivo(null, dez)).toBe(true);
    expect(natalAtivo(null, nov)).toBe(false);
  });
  it('usa o fuso de Brasilia na virada do mes', () => {
    expect(emDezembro(new Date('2026-12-01T01:00:00Z'))).toBe(false); // ainda 30/11 22h em Brasilia
    expect(emDezembro(new Date('2026-12-01T04:00:00Z'))).toBe(true);
    expect(emDezembro(new Date('2027-01-01T01:00:00Z'))).toBe(true); // 31/12 22h em Brasilia
    expect(emDezembro(new Date('2027-01-01T04:00:00Z'))).toBe(false);
  });
  it('a escolha do usuario vale mais que a data', () => {
    expect(natalAtivo('off', dez)).toBe(false);
    expect(natalAtivo('on', nov)).toBe(true);
  });
});
