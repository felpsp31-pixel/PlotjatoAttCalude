// O servidor devolve no máximo 1000 linhas por consulta e corta o resto sem
// avisar. Esta função pede de mil em mil até acabar.
export const TAMANHO_PAGINA = 1000;

type Pagina<T> = PromiseLike<{ data: T[] | null; error: unknown }>;

/** `consulta(de, ate)` deve aplicar `.order(...)` estável e `.range(de, ate)`. */
export async function buscarTodas<T>(consulta: (de: number, ate: number) => Pagina<T>): Promise<T[]> {
  const todas: T[] = [];
  for (let de = 0; ; de += TAMANHO_PAGINA) {
    const { data, error } = await consulta(de, de + TAMANHO_PAGINA - 1);
    if (error) throw error;
    todas.push(...(data ?? []));
    if (!data || data.length < TAMANHO_PAGINA) return todas;
  }
}
