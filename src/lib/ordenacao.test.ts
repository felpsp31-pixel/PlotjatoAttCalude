import { describe, it, expect } from 'vitest';
import { compararNomes, ordenarPorNome } from './ordenacao';

describe('ordem alfabética padrão', () => {
  it('ignora maiúscula e acento, números em ordem natural', () => {
    const nomes = ['Zeta', 'ana', 'Ítalo', 'Beta', 'Obra 10', 'Obra 2', 'Álvaro', 'italo b'];
    expect(ordenarPorNome(nomes.map(name => ({ name }))).map(x => x.name))
      .toEqual(['Álvaro', 'ana', 'Beta', 'Ítalo', 'italo b', 'Obra 2', 'Obra 10', 'Zeta']);
  });
  it('não altera a lista original e tolera vazio', () => {
    const l = [{ name: 'b' }, { name: 'a' }];
    ordenarPorNome(l);
    expect(l[0].name).toBe('b');
    expect(compararNomes(undefined, 'a')).toBeLessThan(0);
  });
});
