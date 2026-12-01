import { describe, it, expect } from 'vitest';
import { buscarTodas } from './buscarTodas';

const fonte = (n: number) => Array.from({ length: n }, (_, i) => i);
const servidor = (dados: number[]) => (de: number, ate: number) =>
  Promise.resolve({ data: dados.slice(de, ate + 1), error: null });

describe('buscarTodas', () => {
  it('junta todas as páginas além de 1000', async () => {
    expect(await buscarTodas(servidor(fonte(2350)))).toHaveLength(2350);
  });
  it('exatamente 1000 pede mais uma página e para', async () => {
    let chamadas = 0;
    const r = await buscarTodas((de, ate) => { chamadas++; return servidor(fonte(1000))(de, ate); });
    expect(r).toHaveLength(1000);
    expect(chamadas).toBe(2);
  });
  it('erro do servidor interrompe', async () => {
    await expect(buscarTodas(() => Promise.resolve({ data: null, error: new Error('x') }))).rejects.toThrow('x');
  });
});
