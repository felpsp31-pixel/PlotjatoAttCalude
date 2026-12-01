// Tema natalino: liga sozinho em dezembro (horario de Brasilia) e pode ser
// desligado/ligado pelo usuario. A escolha fica guardada neste aparelho.
import { useSyncExternalStore } from 'react';
import { hojeBR } from '@/lib/dataLocal';

const CHAVE = 'natal_tema';
const EVENTO = 'natal-tema-mudou';

export type PreferenciaNatal = 'on' | 'off' | null;

export function emDezembro(agora = new Date()): boolean {
  return hojeBR(agora).slice(5, 7) === '12';
}

/** Dezembro liga por padrao; 'off' desliga; 'on' forca (ex.: pre-visualizar). */
export function natalAtivo(preferencia: PreferenciaNatal, agora = new Date()): boolean {
  if (preferencia === 'off') return false;
  if (preferencia === 'on') return true;
  return emDezembro(agora);
}

export function lerPreferenciaNatal(): PreferenciaNatal {
  try {
    const v = localStorage.getItem(CHAVE);
    return v === 'on' || v === 'off' ? v : null;
  } catch {
    return null;
  }
}

export function salvarPreferenciaNatal(v: PreferenciaNatal) {
  try {
    if (v) localStorage.setItem(CHAVE, v); else localStorage.removeItem(CHAVE);
  } catch { /* sem armazenamento: vale so ate recarregar */ }
  window.dispatchEvent(new Event(EVENTO));
}

function assinar(cb: () => void) {
  window.addEventListener(EVENTO, cb);
  window.addEventListener('storage', cb);
  return () => { window.removeEventListener(EVENTO, cb); window.removeEventListener('storage', cb); };
}

export function useNatal() {
  const ativo = useSyncExternalStore(assinar, () => natalAtivo(lerPreferenciaNatal()), () => false);
  const dezembro = emDezembro();
  return {
    ativo,
    /** O botao so aparece em dezembro, ou se alguem forcou o tema fora da epoca. */
    mostrarBotao: dezembro || lerPreferenciaNatal() === 'on',
    alternar: () => salvarPreferenciaNatal(ativo ? 'off' : 'on'),
  };
}
