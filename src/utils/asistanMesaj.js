/**
 * Asistan mesajını ekranda okunaklı göstermek için hafif temizlik.
 * (AI yine de markdown gönderirse yıldızları kaldırır.)
 */
export function asistanMesajTemizle(content) {
  return String(content || "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
