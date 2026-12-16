// PDF com os recibos do mês de um cliente, para anexar no e-mail.
import type { LogoPdf } from './logoPdf';

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataBR = (iso: string) => iso.split('-').reverse().join('/');

export interface LinhaDemonstrativo {
  numero: string;
  data: string;          // AAAA-MM-DD
  solicitante: string;
  obra: string;
  servicos: string;
  total: number;
  pago: boolean;
}

export interface DadosDemonstrativo {
  empresa: string;
  cliente: string;
  documento?: string;
  mesRotulo: string;
  recibos: LinhaDemonstrativo[];
  logo?: LogoPdf | null;
}

/** "12× Plotagem A1; 2× Placa" — resumo dos itens do recibo. */
export function resumoServicos(lines: { description?: string; quantity?: number }[]): string {
  return (lines ?? [])
    .filter(l => (l.description ?? '').trim())
    .map(l => `${Number(l.quantity) || 1}× ${(l.description ?? '').trim()}`)
    .join('; ');
}

export function nomeArquivoDemonstrativo(cliente: string, ym: string) {
  const limpo = cliente.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, ' ');
  return `Recibos ${limpo || 'cliente'} ${ym}.pdf`;
}

export async function gerarDemonstrativoPdf(d: DadosDemonstrativo) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  const W = doc.internal.pageSize.getWidth();
  const M = 12;
  if (d.logo) {
    try { doc.addImage(d.logo.data, d.logo.fmt, W - M - d.logo.w, 8, d.logo.w, d.logo.h); } catch { /* sem logo */ }
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(d.empresa || 'Plotjato', M, 16);
  doc.setFontSize(12);
  doc.text(`Demonstrativo de recibos — ${d.mesRotulo}`, M, 24);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Cliente: ${d.cliente}${d.documento ? `   ·   CNPJ/CPF: ${d.documento}` : ''}`, M, 31);
  doc.setDrawColor(200);
  doc.line(M, 34, W - M, 34);

  const ordenados = [...d.recibos].sort((a, b) => a.data.localeCompare(b.data) || Number(a.numero) - Number(b.numero));
  const total = ordenados.reduce((s, r) => s + r.total, 0);
  const pago = ordenados.filter(r => r.pago).reduce((s, r) => s + r.total, 0);
  autoTable(doc, {
    theme: 'grid',
    startY: 38,
    margin: { left: M, right: M },
    styles: { fontSize: 8.5, cellPadding: 1.8, valign: 'top' },
    headStyles: { fillColor: [55, 65, 81], textColor: 255 },
    footStyles: { fillColor: [235, 237, 240], textColor: 20, fontStyle: 'bold' },
    head: [['Nº', 'Data', 'Solicitante', 'Obra', 'Serviços', 'Situação', 'Valor']],
    body: ordenados.map(r => [r.numero, dataBR(r.data), r.solicitante || '—', r.obra || '—', r.servicos || '—', r.pago ? 'Pago' : 'A pagar', brl(r.total)]),
    foot: [
      [{ content: `Total (${ordenados.length} recibo${ordenados.length === 1 ? '' : 's'})`, colSpan: 6 }, brl(total)],
      ...(pago > 0.004 ? [[{ content: 'Já pago', colSpan: 6 }, brl(pago)], [{ content: 'A pagar', colSpan: 6 }, brl(total - pago)]] : []),
    ],
    showFoot: 'lastPage',
    columnStyles: {
      0: { cellWidth: 14 }, 1: { cellWidth: 22 }, 2: { cellWidth: 38 }, 3: { cellWidth: 42 },
      5: { cellWidth: 20, halign: 'center' }, 6: { cellWidth: 28, halign: 'right' },
    },
    didParseCell: (c) => {
      if (c.section === 'head' && c.column.index === 6) c.cell.styles.halign = 'right';
      if (c.section === 'foot') c.cell.styles.halign = 'right';
    },
  });
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(140);
    doc.text(`Página ${i} de ${n}`, W - M, doc.internal.pageSize.getHeight() - 6, { align: 'right' });
  }
  doc.setTextColor(0);
  return doc;
}
