// PDF do fechamento mensal.
//  Página 1: faturamento de cada cliente faturado (ordem alfabética).
//  Página 2: faturamento geral do mês — total da aba Faturado e da aba Avulso.
// Usa a mesma conta da prévia/fechamento (recibos pela data; avulso = sem cliente cadastrado).
import type { Previa } from './previaFechamento';

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export interface DadosFechamentoPdf {
  previa: Previa;
  /** Ex.: "Novembro de 2026". */
  mesRotulo: string;
  empresa: string;
  /** CNPJ/CPF por id de cliente (vazio quando não cadastrado). */
  documentos: Map<string, string>;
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
    autoTable(doc, {
      ...estiloTabela,
      startY: 40,
      head: [['Cliente', 'CNPJ/CPF', 'Recibos', 'Pago no ato', 'A receber', 'Total']],
      body: previa.clientes.map(c => [
        c.nome,
        d.documentos.get(c.clienteId) || '—',
        String(c.recibos),
        c.pago ? brl(c.pago) : '—',
        brl(c.total - c.pago),
        brl(c.total),
      ]),
      foot: [[
        `Total (${previa.clientes.length} cliente${previa.clientes.length === 1 ? '' : 's'})`, '',
        String(previa.clientes.reduce((s, c) => s + c.recibos, 0)),
        brl(previa.totalPago),
        brl(previa.totalClientes - previa.totalPago),
        brl(previa.totalClientes),
      ]],
      columnStyles: {
        1: { cellWidth: 36 },
        2: { halign: 'right', cellWidth: 17 },
        3: { halign: 'right', cellWidth: 26 },
        4: { halign: 'right', cellWidth: 26 },
        5: { halign: 'right', cellWidth: 28 },
      },
      showFoot: 'lastPage',
      didParseCell: (c) => { if (c.section !== 'body' && c.column.index >= 2) c.cell.styles.halign = 'right'; },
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
