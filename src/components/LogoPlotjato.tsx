import { useNatal } from '@/lib/natal';

/** Logo da Plotjato; em dezembro ganha um gorro de Papai Noel na "cabeça" (a bolinha vermelha). */
const LogoPlotjato = ({ alt, className }: { alt: string; className?: string }) => {
  const { ativo } = useNatal();
  return (
    <span className={ativo ? 'relative inline-block mt-3' : 'inline-block'}>
      <img src="/logo.png" alt={alt} className={className} />
      {ativo && (
        <svg
          aria-hidden
          viewBox="0 0 120 100"
          className="absolute pointer-events-none"
          style={{ left: '70%', top: '-11%', width: '40%', overflow: 'visible', transform: 'rotate(14deg)', transformOrigin: '50% 80%' }}
        >
          {/* gorro */}
          <path d="M14 78 C 16 36, 44 8, 82 12 C 96 14, 104 22, 112 40 C 108 34, 100 34, 96 38 C 98 52, 104 66, 108 78 Z"
            fill="#b3121d" stroke="#ffffff" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M26 70 C 30 42, 50 22, 74 18" fill="none" stroke="#e04552" strokeWidth="4" strokeLinecap="round" opacity=".7" />
          {/* barra de pelo */}
          <rect x="4" y="68" width="116" height="24" rx="12" fill="#ffffff" stroke="#94a3b8" strokeWidth="2" />
          {/* pompom */}
          <circle cx="108" cy="42" r="12" fill="#ffffff" stroke="#94a3b8" strokeWidth="2" />
        </svg>
      )}
    </span>
  );
};

export default LogoPlotjato;
