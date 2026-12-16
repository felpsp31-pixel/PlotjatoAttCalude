import { useState } from 'react';
import { Mail, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useRecibos } from '@/contexts/RecibosContext';
import { buscarTodas } from '@/lib/buscarTodas';
import { mesBR } from '@/lib/previaFechamento';
import { mesAnterior } from '@/components/FechamentoPdfButton';
import { carregarLogo } from '@/lib/logoPdf';
import { gerarDemonstrativoPdf, nomeArquivoDemonstrativo, resumoServicos } from '@/lib/demonstrativoPdf';
import { montarEmailRecibos, separarEmails } from '@/lib/emailRecibos';
import type { Entity } from '@/types/finance';

/** Baixa o PDF com os recibos do mês do cliente e abre o Gmail com o e-mail pronto. */
const EnviarRecibosEmail = ({ entity }: { entity: Entity }) => {
  const { empresaInfo, solicitantes, obras } = useRecibos();
  const [aberto, setAberto] = useState(false);
  const [mes, setMes] = useState(mesAnterior);
  const [gerando, setGerando] = useState(false);
  const emails = separarEmails(entity.email);

  const enviar = async () => {
    let intervalo;
    try { intervalo = mesBR(mes); } catch { toast.error('Escolha um mês válido.'); return; }
    // A aba do Gmail precisa abrir já no clique; senão o navegador bloqueia como pop-up.
    const aba = window.open('about:blank', '_blank');
    setGerando(true);
    try {
      const recibos = await buscarTodas((de, ate) => supabase
        .from('recibos')
        .select('id, number, date, total, is_pago, lines, solicitante_id, obra_id, obra_avulsa')
        .eq('cliente_id', entity.id)
        .gte('date', intervalo.inicio)
        .lte('date', intervalo.fim)
        .order('id')
        .range(de, ate));
      if (recibos.length === 0) {
        aba?.close();
        toast.warning(`${entity.name} não tem recibos em ${intervalo.rotuloLongo}.`);
        return;
      }
      const nomeSol = new Map(solicitantes.map(s => [s.id, s.name]));
      const nomeObra = new Map(obras.map(o => [o.id, o.name]));
      const linhas = recibos.map(r => ({
        numero: r.number,
        data: r.date,
        solicitante: nomeSol.get(r.solicitante_id ?? '') ?? '',
        obra: nomeObra.get(r.obra_id ?? '') ?? r.obra_avulsa ?? '',
        servicos: resumoServicos((r.lines ?? []) as { description?: string; quantity?: number }[]),
        total: Number(r.total),
        pago: !!r.is_pago,
      }));
      const doc = await gerarDemonstrativoPdf({
        empresa: empresaInfo?.name ?? '', cliente: entity.name, documento: entity.document,
        mesRotulo: intervalo.rotuloLongo, recibos: linhas, logo: await carregarLogo(empresaInfo?.logo),
      });
      doc.save(nomeArquivoDemonstrativo(entity.name, mes));

      const total = linhas.reduce((s, l) => s + l.total, 0);
      const aPagar = linhas.filter(l => !l.pago).reduce((s, l) => s + l.total, 0);
      const { linkGmail } = montarEmailRecibos({
        cliente: entity.name, emails, mesRotulo: intervalo.rotuloLongo, ym: mes,
        quantidade: linhas.length, total, aPagar, empresa: empresaInfo?.name ?? '',
      });
      if (aba) aba.location.href = linkGmail; else window.open(linkGmail, '_blank');
      toast.success('PDF baixado. Anexe-o no e-mail que abriu no Gmail.', { duration: 8000 });
      if (emails.length === 0) toast.warning('Este cliente não tem e-mail no cadastro: preencha o destinatário no Gmail.', { duration: 10000 });
      setAberto(false);
    } catch (e) {
      aba?.close();
      console.error('Enviar recibos por e-mail:', e);
      toast.error(`Não consegui preparar o e-mail: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setGerando(false);
    }
  };

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 shrink-0">
          <Mail className="h-4 w-4" />
          <span className="hidden sm:inline">Enviar recibos por e-mail</span>
          <span className="sm:hidden">E-mail</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Enviar recibos por e-mail</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="text-sm">
            <span className="text-muted-foreground">Para: </span>
            {emails.length > 0
              ? <span className="font-medium break-all">{emails.join(', ')}</span>
              : <span className="text-destructive">sem e-mail no cadastro do cliente</span>}
          </div>
          <div>
            <Label htmlFor="mes-envio-recibos">Mês dos recibos</Label>
            <Input id="mes-envio-recibos" type="month" value={mes} onChange={e => setMes(e.target.value)} className="text-base mt-1" />
          </div>
          <p className="text-xs text-muted-foreground">
            O PDF com os recibos do mês é baixado e o Gmail abre com o e-mail pronto. Depois é só anexar o PDF e enviar.
          </p>
          <Button className="w-full min-h-[44px]" onClick={enviar} disabled={gerando || !mes}>
            {gerando ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Preparando…</> : 'Baixar PDF e abrir Gmail'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EnviarRecibosEmail;
