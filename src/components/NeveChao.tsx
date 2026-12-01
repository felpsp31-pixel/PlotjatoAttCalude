import { useNatal } from '@/lib/natal';

/** Neve acumulada no rodape da pagina, com um boneco de neve (so em telas largas). */
const NeveChao = () => {
  const { ativo } = useNatal();
  if (!ativo) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed bottom-0 left-0 right-0 z-[55] print:hidden">
      <svg viewBox="0 0 1440 140" preserveAspectRatio="none" className="block w-full h-[60px] sm:h-[110px]">
        <path d="M0 140 L0 70 C 120 30, 220 50, 340 66 C 470 84, 560 40, 700 48 C 840 56, 920 86, 1060 70 C 1190 56, 1300 28, 1440 62 L1440 140 Z"
          fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <path d="M0 140 L0 104 C 180 84, 300 112, 470 100 C 650 88, 760 116, 940 104 C 1100 94, 1280 84, 1440 106 L1440 140 Z"
          fill="#eef4fb" />
      </svg>
      <svg viewBox="0 0 110 160" className="hidden sm:block absolute right-[7%] bottom-[44px] h-[150px] w-auto">
        <ellipse cx="55" cy="154" rx="40" ry="6" fill="#0f172a" opacity=".12" />
        <circle cx="55" cy="118" r="34" fill="#fff" stroke="#cbd5e1" strokeWidth="2" />
        <circle cx="55" cy="68" r="26" fill="#fff" stroke="#cbd5e1" strokeWidth="2" />
        <circle cx="55" cy="30" r="19" fill="#fff" stroke="#cbd5e1" strokeWidth="2" />
        {/* gorro */}
        <path d="M37 22 C 38 4, 58 -2, 70 8 C 74 12, 74 18, 74 22 Z" fill="#b3121d" stroke="#fff" strokeWidth="1.5" />
        <rect x="34" y="19" width="42" height="9" rx="4.5" fill="#fff" stroke="#cbd5e1" strokeWidth="1.5" />
        <circle cx="72" cy="7" r="5" fill="#fff" stroke="#cbd5e1" strokeWidth="1.5" />
        {/* rosto */}
        <circle cx="49" cy="33" r="2" fill="#111827" /><circle cx="61" cy="33" r="2" fill="#111827" />
        <path d="M55 37 L74 41 L55 43 Z" fill="#f97316" />
        <path d="M48 44 Q55 49 62 44" fill="none" stroke="#111827" strokeWidth="1.6" strokeLinecap="round" />
        {/* cachecol */}
        <path d="M38 50 Q55 60 72 50 L72 58 Q55 68 38 58 Z" fill="#16a34a" />
        <path d="M64 56 L72 82 L62 82 L58 60 Z" fill="#b3121d" />
        {/* botões e braços */}
        <circle cx="55" cy="80" r="2.4" fill="#111827" /><circle cx="55" cy="94" r="2.4" fill="#111827" />
        <circle cx="55" cy="112" r="2.6" fill="#111827" /><circle cx="55" cy="128" r="2.6" fill="#111827" />
        <path d="M30 72 L8 56 M14 60 L10 50" stroke="#6b4423" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M80 72 L102 56 M96 60 L100 50" stroke="#6b4423" strokeWidth="3" strokeLinecap="round" fill="none" />
      </svg>
    </div>
  );
};

export default NeveChao;
