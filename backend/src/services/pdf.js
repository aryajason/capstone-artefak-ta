const { PDFDocument, StandardFonts, degrees, grayscale } = require("pdf-lib");

const BRAND = "DIKE UGM · Repository Artefak TA";
// Hampir hitam dan agak transparan: jelas terlihat, tetapi teks skripsi di bawahnya tetap terbaca.
const WATERMARK_COLOR = grayscale(0.1);
const WATERMARK_OPACITY = 0.35;

// Membuka PDF dengan pdf-lib. Gagal untuk file yang rusak, yang bukan PDF, dan yang dikunci password
// (pdf-lib menolak PDF terenkripsi). Mengembalikan null kalau tidak bisa dibuka.
async function openPdf(bytes) {
  try {
    const pdf = await PDFDocument.load(bytes);
    return pdf.getPageCount() > 0 ? pdf : null;
  } catch {
    return null;
  }
}

async function canOpenPdf(bytes) {
  return (await openPdf(bytes)) !== null;
}

// "26 Nov 2026 19:04 WIB", selalu dalam waktu Jakarta, di mana pun server berjalan.
function formatWib(date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jakarta",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return `${parts.day} ${parts.month} ${parts.year} ${parts.hour}:${parts.minute} WIB`;
}

// Salinan PDF dengan watermark miring dan transparan di setiap halaman: nama repository, email yang melihat,
// dan waktunya. File aslinya tidak diubah. Mengembalikan null kalau PDF-nya tidak bisa dibuka.
async function stampPdf(bytes, email, date) {
  const pdf = await openPdf(bytes);
  if (!pdf) return null;
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const lines = [BRAND, email, formatWib(date)];

  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    // Baris terpanjang mengisi kira-kira 55% diagonal halaman.
    const diagonal = Math.hypot(width, height);
    const widest = Math.max(...lines.map((line) => font.widthOfTextAtSize(line, 1)));
    const size = (diagonal * 0.55) / widest;
    const angle = Math.atan2(height, width);

    lines.forEach((line, i) => {
      // Setiap baris diletakkan di tengah halaman, di sepanjang garis diagonal, satu di bawah yang lain.
      const lineWidth = font.widthOfTextAtSize(line, size);
      const offset = (i - (lines.length - 1) / 2) * size * 1.4;
      const x = width / 2 - (lineWidth / 2) * Math.cos(angle) + offset * Math.sin(angle);
      const y = height / 2 - (lineWidth / 2) * Math.sin(angle) - offset * Math.cos(angle);
      page.drawText(line, {
        x,
        y,
        size,
        font,
        color: WATERMARK_COLOR,
        opacity: WATERMARK_OPACITY,
        rotate: degrees((angle * 180) / Math.PI),
      });
    });
  }
  return Buffer.from(await pdf.save());
}

module.exports = { canOpenPdf, stampPdf };
