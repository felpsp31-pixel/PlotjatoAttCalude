// PDF do fechamento mensal.
//  Página 1: faturamento de cada cliente faturado (ordem alfabética).
//  Página 2: faturamento geral do mês — total da aba Faturado e da aba Avulso.
// Usa a mesma conta da prévia/fechamento (recibos pela data; avulso = sem cliente cadastrado).
import type { Previa } from './previaFechamento';
import type { LogoPdf } from './logoPdf';
export type { LogoPdf } from './logoPdf';

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export interface DadosFechamentoPdf {
  previa: Previa;
  /** Ex.: "Novembro de 2026". */
  mesRotulo: string;
  empresa: string;
  /** CNPJ/CPF por id de cliente (vazio quando não cadastrado). */
  documentos: Map<string, string>;
  /** Situação do faturamento de cada cliente no mês (ver situacaoCliente). */
  situacoes?: Map<string, Situacao>;
  /** Logo já carregada (data URL + tamanho em mm). */
  logo?: LogoPdf | null;
  geradoEm?: Date;
}

/** Números da página de faturamento geral. */
export function resumoGeral(previa: Previa) {
  const recibosFaturado = previa.clientes.reduce((s, c) => s + c.recibos, 0);
  const recibosAvulso = previa.avulsos.reduce((s, a) => s + a.recibos, 0);
  return {
    faturado: { recibos: recibosFaturado, total: previa.totalClientes },
    avulso: { recibos: recibosAvulso, total: previa.totalAvulsos },
    geral: { recibos: recibosFaturado + recibosAvulso, total: previa.totalClientes + previa.totalAvulsos },
  };
}

export type Situacao = 'Pago' | 'Em aberto';

/**
 * Pago quando todos os lançamentos do cliente naquele mês estão pagos.
 * Se o mês ainda não foi fechado (sem lançamentos), vale o recibo: só é
 * "Pago" se todos os recibos foram pagos no ato.
 */
export function situacaoCliente(
  cliente: { total: number; pago: number },
  lancamentos: { status: string }[],
): Situacao {
  if (lancamentos.length > 0) return lancamentos.every(l => l.status === 'paid') ? 'Pago' : 'Em aberto';
  return cliente.total > 0 && cliente.pago >= cliente.total - 0.005 ? 'Pago' : 'Em aberto';
}

export function nomeArquivoFechamento(ym: string) {
  return `Fechamento ${ym}.pdf`;
}

export async function gerarFechamentoPdf(d: DadosFechamentoPdf) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const M = 15;
  const quando = (d.geradoEm ?? new Date()).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  const cabecalho = (titulo: string) => {
    if (d.logo) {
      try { doc.addImage(d.logo.data, d.logo.fmt, W - M - d.logo.w, 8, d.logo.w, d.logo.h); }
      catch (e) { console.warn('Logo no PDF do fechamento:', e); }
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(d.empresa || 'Plotjato', M, 18);
    doc.setFontSize(12);
    doc.text(titulo, M, 26);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(110);
    doc.text(`Referência: ${d.mesRotulo}`, M, 32);
    doc.text(`Gerado em ${quando}`, W - M, 32, { align: 'right' });
    doc.setTextColor(0);
    doc.setDrawColor(200);
    doc.line(M, 35, W - M, 35);
  };

  const estiloTabela = {
    theme: 'grid' as const,
    margin: { left: M, right: M },
    styles: { fontSize: 9, cellPadding: 2 },
    headStyles: { fillColor: [55, 65, 81] as [number, number, number], textColor: 255 },
    footStyles: { fillColor: [235, 237, 240] as [number, number, number], textColor: 20, fontStyle: 'bold' as const },
  };

  // ---------- Página 1: por cliente faturado ----------
  cabecalho('Fechamento mensal — faturamento por cliente');
  const { previa } = d;
  if (previa.clientes.length === 0) {
    doc.setFontSize(10);
    doc.text('Nenhum recibo de cliente faturado neste mês.', M, 45);
  } else {
    const sit = (id: string, c: { total: number; pago: number }) => d.situacoes?.get(id) ?? situacaoCliente(c, []);
    const totalPago = previa.clientes.filter(c => sit(c.clienteId, c) === 'Pago').reduce((t, c) => t + c.total, 0);
    autoTable(doc, {
      ...estiloTabela,
      startY: 40,
      head: [['Cliente', 'CNPJ/CPF', 'Recibos', 'Valor faturado', 'Situação']],
      body: previa.clientes.map(c => [
        c.nome,
        d.documentos.get(c.clienteId) || '—',
        String(c.recibos),
        brl(c.total),
        sit(c.clienteId, c),
      ]),
      foot: [
        [`Total (${previa.clientes.length} cliente${previa.clientes.length === 1 ? '' : 's'})`, '',
          String(previa.clientes.reduce((t, c) => t + c.recibos, 0)), brl(previa.totalClientes), ''],
        ['Pago', '', '', brl(totalPago), ''],
        ['Em aberto', '', '', brl(previa.totalClientes - totalPago), ''],
      ],
      columnStyles: {
        1: { cellWidth: 38 },
        2: { halign: 'right', cellWidth: 18 },
        3: { halign: 'right', cellWidth: 32 },
        4: { halign: 'center', cellWidth: 24 },
      },
      showFoot: 'lastPage',
      didParseCell: (c) => {
        if (c.section !== 'body' && (c.column.index === 2 || c.column.index === 3)) c.cell.styles.halign = 'right';
        if (c.section === 'head' && c.column.index === 4) c.cell.styles.halign = 'center';
        if (c.section === 'body' && c.column.index === 4) {
          c.cell.styles.fontStyle = 'bold';
          c.cell.styles.textColor = c.cell.raw === 'Pago' ? [22, 128, 61] : [185, 28, 28];
        }
      },
    });
  }

  // ---------- Página 2: faturamento geral ----------
  doc.addPage();
  cabecalho('Faturamento geral do mês');
  const g = resumoGeral(previa);
  autoTable(doc, {
    ...estiloTabela,
    startY: 40,
    styles: { fontSize: 11, cellPadding: 3 },
    head: [['Origem', 'Recibos', 'Valor gerado']],
    body: [
      ['Faturado (clientes cadastrados)', String(g.faturado.recibos), brl(g.faturado.total)],
      ['Avulso', String(g.avulso.recibos), brl(g.avulso.total)],
    ],
    foot: [['Total gerado no mês', String(g.geral.recibos), brl(g.geral.total)]],
    columnStyles: { 1: { halign: 'right', cellWidth: 25 }, 2: { halign: 'right', cellWidth: 45 } },
    didParseCell: (c) => { if (c.section !== 'body' && c.column.index >= 1) c.cell.styles.halign = 'right'; },
  });
  const fimTabela = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 80;
  doc.setFontSize(8.5);
  doc.setTextColor(110);
  doc.text(
    doc.splitTextToSize(
      'Faturado: soma dos recibos dos clientes cadastrados (é o que vira lançamento no dia 1º). '
      + 'Avulso: soma dos recibos de clientes avulsos, que não entram nos lançamentos mensais.',
      W - 2 * M,
    ),
    M, fimTabela + 7,
  );
  doc.setTextColor(0);

  // Rodapé com número da página
  const paginas = doc.getNumberOfPages();
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(140);
    doc.text(`Página ${i} de ${paginas}`, W - M, doc.internal.pageSize.getHeight() - 8, { align: 'right' });
  }
  doc.setTextColor(0);
  return doc;
}
