import { useEffect, useMemo } from 'react';
import { useNatal } from '@/lib/natal';

const CORES = ['#e11d48', '#facc15', '#22c55e', '#38bdf8'];

/** Pisca-pisca no topo e neve caindo. Nao captura cliques e respeita "reduzir movimento". */
const NatalDecor = () => {
  const { ativo } = useNatal();

  useEffect(() => {
    document.documentElement.classList.toggle('natal', ativo);
    return () => document.documentElement.classList.remove('natal');
  }, [ativo]);

  const flocos = useMemo(() => Array.from({ length: 28 }, (_, i) => ({
    left: (i * 37) % 100,
    tamanho: 5 + ((i * 7) % 5),
    duracao: 9 + ((i * 5) % 9),
    atraso: -((i * 3) % 14),
    deriva: ((i * 11) % 40) - 20,
  })), []);

  if (!ativo) return null;
  return (
    <div aria-hidden className="natal-decor pointer-events-none fixed inset-0 z-[60] overflow-hidden print:hidden">
      <div className="natal-fio" />
      <div className="natal-luzes">
        {Array.from({ length: 36 }, (_, i) => (
          <span key={i} className="natal-luz" style={{
            background: CORES[i % CORES.length],
            color: CORES[i % CORES.length],
            animationDelay: `${(i % 6) * 0.35}s`,
            marginTop: i % 2 ? 3 : 0,
          }} />
        ))}
      </div>
      {flocos.map((f, i) => (
        <span key={i} className="natal-floco" style={{
          left: `${f.left}%`, width: f.tamanho, height: f.tamanho,
          animationDuration: `${f.duracao}s`, animationDelay: `${f.atraso}s`,
          ['--deriva' as string]: `${f.deriva}px`,
        }} />
      ))}
    </div>
  );
};

export default NatalDecor;
