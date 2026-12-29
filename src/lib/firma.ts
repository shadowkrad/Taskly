/**
 * La firma del cliente sul rapportino si salva in un solo campo di testo:
 * - solo il nome:            "Mario Rossi"
 * - firma disegnata + nome:  "data:image/png;base64,....#Mario%20Rossi"
 */
export function impacchettaFirma(nome: string, immagine: string | null): string {
  const n = nome.trim();
  if (immagine && immagine.startsWith("data:image/")) return `${immagine}#${encodeURIComponent(n)}`;
  return n;
}

export function leggiFirma(valore?: string | null): { nome: string; immagine: string | null } {
  if (!valore) return { nome: "", immagine: null };
  if (valore.startsWith("data:image/")) {
    const i = valore.lastIndexOf("#");
    const immagine = i > 0 ? valore.slice(0, i) : valore;
    let nome = "";
    try { nome = i > 0 ? decodeURIComponent(valore.slice(i + 1)) : ""; } catch { nome = ""; }
    return { nome, immagine };
  }
  return { nome: valore, immagine: null };
}
