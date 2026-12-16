// Padrão do sistema: nomes em ordem alfabética, em português, sem diferenciar
// maiúscula/minúscula nem acento ("ana" junto de "Ana", "Ítalo" junto de "Italo"),
// e com números em ordem natural ("Obra 2" antes de "Obra 10").
const colador = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true });

export const compararNomes = (a?: string | null, b?: string | null) =>
  colador.compare((a ?? '').trim(), (b ?? '').trim());

export const porNome = <T extends { name: string }>(a: T, b: T) => compararNomes(a.name, b.name);

/** Cópia da lista em ordem alfabética pelo campo `name` (não altera a original). */
export const ordenarPorNome = <T extends { name: string }>(lista: readonly T[]): T[] => [...lista].sort(porNome);
