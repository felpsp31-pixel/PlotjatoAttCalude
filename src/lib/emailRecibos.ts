// Monta o e-mail de envio dos recibos do mês e o link que abre o Gmail já preenchido.
// O anexo (PDF) é colocado à mão: nenhum navegador deixa um link anexar arquivo.
const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Separa os e-mails do cadastro (aceita vírgula, ponto e vírgula ou espaço) e descarta os inválidos. */
export function separarEmails(texto?: string | null): string[] {
  return (texto ?? '')
    .split(/[\s,;]+/)
    .map(e => e.trim())
    .filter(e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
}

/** Vencimento padrão do fechamento: dia 10 do mês seguinte ao de referência ("AAAA-MM"). */
export function vencimentoDoMes(ym: string): string {
  const [a, m] = ym.split('-').map(Number);
  const ano = m === 12 ? a + 1 : a;
  const mes = m === 12 ? 1 : m + 1;
  return `10/${String(mes).padStart(2, '0')}/${ano}`;
}

export interface DadosEmailRecibos {
  cliente: string;
  emails: string[];
  mesRotulo: string;      // "Novembro de 2026"
  ym: string;             // "2026-11"
  quantidade: number;
  total: number;
  aPagar: number;         // recibos não pagos no ato
  empresa: string;
}

export function montarEmailRecibos(d: DadosEmailRecibos) {
  const assunto = `Recibos de ${d.mesRotulo} — ${d.empresa || 'Plotjato'}`;
  const linhas = [
    `Olá, ${d.cliente}!`,
    '',
    `Segue em anexo o demonstrativo dos recibos de ${d.mesRotulo} (${d.quantidade} recibo${d.quantidade === 1 ? '' : 's'}), no total de ${brl(d.total)}.`,
  ];
  if (d.aPagar > 0.004) {
    if (d.aPagar < d.total - 0.004) linhas.push(`Valor a pagar (descontados os recibos já pagos): ${brl(d.aPagar)}.`);
    linhas.push(`Vencimento: ${vencimentoDoMes(d.ym)}.`);
  } else {
    linhas.push('Todos os recibos deste mês já estão pagos.');
  }
  linhas.push('', 'Qualquer dúvida, estamos à disposição.', '', 'Atenciosamente,', d.empresa || 'Plotjato');
  const corpo = linhas.join('\n');
  const params = new URLSearchParams({ view: 'cm', fs: '1', to: d.emails.join(','), su: assunto, body: corpo });
  return { assunto, corpo, linkGmail: `https://mail.google.com/mail/?${params.toString()}` };
}
