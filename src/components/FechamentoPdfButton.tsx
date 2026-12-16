import { useState } from 'react';
import { FileDown, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useRecibos } from '@/contexts/RecibosContext';
import { buscarTodas } from '@/lib/buscarTodas';
import { calcularPrevia, mesBR } from '@/lib/previaFechamento';
import { gerarFechamentoPdf, nomeArquivoFechamento, situacaoCliente, type LogoPdf } from '@/lib/fechamentoPdf';

/** Logo da loja para o PDF: a cadastrada na empresa (a mesma dos recibos) ou, sem ela, a do sistema. */
async function carregarLogo(cadastrada?: string): Promise<LogoPdf | null> {
  try {
    let data = cadastrada && cadastrada.startsWith('data:image/') ? cadastrada : '';
    if (!data) {
      const blob = await (await fetch('/logo.png')).blob();
      data = await new Promise<string>((ok, erro) => {
        const r = new FileReader();
        r.onload = () => ok(String(r.result));
        r.onerror = () => erro(r.error);
        r.readAsDataURL(blob);
      });
    }
    const ext = (data.match(/^data:image\/([a-zA-Z]+)/)?.[1] || 'png').toLowerCase();
    const fmt = ext === 'jpg' || ext === 'jpeg' ? 'JPEG' : ext === 'webp' ? 'WEBP' : 'PNG';
    const img = new Image();
    img.src = data;
    await new Promise<void>((ok, erro) => { img.onload = () => ok(); img.onerror = () => erro(new Error('logo')); });
    const ratio = Math.min(38 / img.width, 18 / img.height);
    return { data, fmt, w: img.width * ratio, h: img.height * ratio };
  } catch (e) {
    console.warn('Sem logo no PDF do fechamento:', e);
    return null;
  }
}
import { hojeBR } from '@/lib/dataLocal';

/** Mês anterior ao de hoje (horário de Brasília), no formato AAAA-MM. */
export function mesAnterior(hoje = hojeBR()): string {
  const [a, m] = hoje.split('-').map(Number);
  return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`;
}

const FechamentoPdfButton = () => {
  const { empresaInfo } = useRecibos();
  const [aberto, setAberto] = useState(false);
  const [mes, setMes] = useState(mesAnterior);
  const [gerando, setGerando] = useState(false);

  const baixar = async () => {
    let intervalo;
    try { intervalo = mesBR(mes); } catch { toast.error('Escolha um mês válido.'); return; }
    setGerando(true);
    try {
      const [recibos, { data: clientes, error: cErr }, { data: lancamentos, error: lErr }] = await Promise.all([
        buscarTodas((de, ate) => supabase
          .from('recibos')
          .select('id, cliente_id, cliente_avulso, total, is_pago')
          .gte('date', intervalo.inicio)
          .lte('date', intervalo.fim)
          .order('id')
          .range(de, ate)),
        supabase.from('clientes').select('id, name, cnpj'),
        // Lançamentos gerados no fechamento desse mês (reference_month = "Nov/2026").
        supabase.from('financial_invoices').select('entity_id, status').eq('reference_month', intervalo.rotulo),
      ]);
      if (cErr) throw cErr;
      if (lErr) throw lErr;
      const nomes = new Map((clientes ?? []).map(c => [c.id, c.name]));
      const documentos = new Map((clientes ?? []).map(c => [c.id, c.cnpj ?? '']));
      const previa = calcularPrevia(recibos.map(r => ({ ...r, total: Number(r.total) })), nomes);
      const porCliente = new Map<string, { status: string }[]>();
      for (const l of lancamentos ?? []) {
        if (!porCliente.has(l.entity_id)) porCliente.set(l.entity_id, []);
        porCliente.get(l.entity_id)!.push(l);
      }
      const situacoes = new Map(previa.clientes.map(c => [c.clienteId, situacaoCliente(c, porCliente.get(c.clienteId) ?? [])]));
      const logo = await carregarLogo(empresaInfo?.logo);
      const doc = await gerarFechamentoPdf({
        previa, documentos, situacoes, logo, mesRotulo: intervalo.rotuloLongo, empresa: empresaInfo?.name ?? '',
      });
      doc.save(nomeArquivoFechamento(mes));
      setAberto(false);
    } catch (e) {
      console.error('PDF do fechamento:', e);
      toast.error(`Não consegui gerar o PDF: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setGerando(false);
    }
  };

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1">
          <FileDown className="h-4 w-4" />
          <span className="hidden sm:inline">PDF do fechamento</span>
          <span className="sm:hidden">PDF</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>PDF do fechamento</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label htmlFor="mes-fechamento-pdf">Mês de referência</Label>
            <Input
              id="mes-fechamento-pdf"
              type="month"
              value={mes}
              onChange={e => setMes(e.target.value)}
              className="text-base mt-1"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Página 1: valor faturado de cada cliente, em ordem alfabética, com a situação (pago ou em aberto).
              Página 2: total gerado no mês na aba Faturado e na aba Avulso.
            </p>
          </div>
          <Button className="w-full min-h-[44px]" onClick={baixar} disabled={gerando || !mes}>
            {gerando ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Gerando…</> : 'Baixar PDF'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default FechamentoPdfButton;
