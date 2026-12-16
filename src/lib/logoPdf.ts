// Logo da loja para os PDFs: a cadastrada na empresa (a mesma dos recibos)
// ou, sem ela, a do sistema (/logo.png).
export interface LogoPdf { data: string; fmt: string; w: number; h: number }

export async function carregarLogo(cadastrada?: string, maxW = 38, maxH = 18): Promise<LogoPdf | null> {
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
    const ratio = Math.min(maxW / img.width, maxH / img.height);
    return { data, fmt, w: img.width * ratio, h: img.height * ratio };
  } catch (e) {
    console.warn('PDF sem logo:', e);
    return null;
  }
}
