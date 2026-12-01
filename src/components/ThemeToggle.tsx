import { useTheme } from 'next-themes';
import { Sun, Moon, TreePine } from 'lucide-react';
import { useNatal } from '@/lib/natal';
import { Button } from '@/components/ui/button';

const ThemeToggle = ({ expanded = true }: { expanded?: boolean }) => {
  const { theme, setTheme } = useTheme();
  const isDark = theme === 'dark';
  const natal = useNatal();

  return (
    <>
    <Button
      variant="ghost"
      size="sm"
      className="w-full justify-start gap-3 px-1 min-h-[44px] [&_svg]:size-5"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      {isDark ? <Sun className="h-5 w-5 shrink-0" /> : <Moon className="h-5 w-5 shrink-0" />}
      {expanded && (isDark ? 'Modo Claro' : 'Modo Escuro')}
    </Button>
    {natal.mostrarBotao && (
      <Button
        variant="ghost"
        size="sm"
        className="w-full justify-start gap-3 px-1 min-h-[44px] [&_svg]:size-5"
        onClick={natal.alternar}
        title="Liga/desliga o tema natalino"
      >
        <TreePine className="h-5 w-5 shrink-0" />
        {expanded && (natal.ativo ? 'Desligar Natal' : 'Ligar Natal')}
      </Button>
    )}
    </>
  );
};

export default ThemeToggle;
