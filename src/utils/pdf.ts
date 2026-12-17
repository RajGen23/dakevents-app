// Cross-platform export helpers: PDF (Print + Share) and CSV/Excel (Sharing/Download).
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";
import { Alert, Platform } from "react-native";

/* ────────────────────────────────────────────────────────────────────
 * PDF EXPORT
 * On web → opens a printable HTML window with auto-print (user can
 * "Save as PDF" from the print dialog).
 * On native → uses expo-print + expo-sharing.
 * ─────────────────────────────────────────────────────────────────── */
export async function exportHtmlAsPdf(html: string, filename: string) {
  try {
    if (Platform.OS === "web") {
      // Open a printable popup; works in every modern browser.
      const w = window.open("", "_blank");
      if (!w) {
        alert("Veuillez autoriser les pop-ups pour exporter le PDF.");
        return;
      }
      w.document.write(html);
      w.document.title = filename.replace(/\.pdf$/i, "");
      w.document.close();
      // Give the browser a moment to render before triggering print.
      setTimeout(() => {
        try { w.focus(); w.print(); } catch {}
      }, 400);
      return;
    }

    // ── Native (iOS/Android) ────────────────────────────────────────
    const { uri } = await Print.printToFileAsync({ html, base64: false });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: "application/pdf",
        dialogTitle: filename,
        UTI: "com.adobe.pdf",
      });
    } else {
      Alert.alert("PDF generated", uri);
    }
  } catch (e: any) {
    if (Platform.OS === "web") {
      alert("PDF export failed: " + (e?.message || e));
    } else {
      Alert.alert("PDF export failed", String(e?.message || e));
    }
  }
}

/** Lightweight HTML wrapper with the DakEvents pink theme + brand logo. */
export function wrapPdf(title: string, body: string) {
  return `<!doctype html><html><head><meta charset="utf-8" />
<title>${title}</title>
<style>
  @page { margin: 18mm; }
  body { font-family: -apple-system, 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 0; margin: 0; color: #1F1A1B; }
  .pdf-header { display: flex; align-items: center; justify-content: center; padding: 20px 32px 16px; border-bottom: 2px solid #FBEAEC; }
  .pdf-header img.brand-logo { height: 64px; width: auto; }
  .pdf-title { padding: 12px 32px 0; color: #1F1A1B; font-size: 18px; font-weight: 600; }
  .pdf-body { padding: 12px 32px 28px; }
  h2 { color: #1F1A1B; font-size: 16px; margin: 22px 0 10px; padding-bottom: 6px; border-bottom: 2px solid #FBEAEC; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
  th, td { text-align: left; padding: 9px 12px; border-bottom: 1px solid #F2E6E2; font-size: 12.5px; vertical-align: top; }
  th { background: #FDF4F5; color: #B83E5F; text-transform: uppercase; letter-spacing: 0.5px; font-size: 10px; }
  .row { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid #F2E6E2; }
  .pill { display: inline-block; background: #FDF4F5; color: #D6577A; padding: 3px 10px; border-radius: 999px; font-size: 10.5px; font-weight: 700; margin-left: 6px; }
  .muted { color: #9F9398; font-size: 11px; }
  .pdf-footer {
    margin-top: 18px; padding: 14px 32px;
    border-top: 2px solid #FBEAEC;
    display: flex; justify-content: space-between; align-items: center;
    color: #9F9398; font-size: 10px; letter-spacing: 1px;
  }
  .pdf-footer .brand { color: #D6577A; font-weight: 700; }
  @media print { .no-print { display: none; } }
</style></head><body>
<div class="pdf-header">
  <img class="brand-logo" src="https://customer-assets.emergentagent.com/job_shaadi-connect-27/artifacts/qs5p6aml_1-logo-slogan-600x216.webp" alt="DakEvents" onerror="this.style.display='none'"/>
</div>
<div class="pdf-title">${title}</div>
<div class="pdf-body">${body}</div>
<div class="pdf-footer">
  <span><span class="brand">DakEvents</span> · dakevents.ci</span>
  <span>${new Date().toLocaleDateString()}</span>
</div>
</body></html>`;
}

/* ────────────────────────────────────────────────────────────────────
 * CSV / EXCEL EXPORT
 * Generates a CSV file that opens natively in Excel/Numbers/Sheets.
 * Each row is a string array. Special characters are escaped.
 * ─────────────────────────────────────────────────────────────────── */
function escapeCsvCell(v: any): string {
  if (v === null || v === undefined) return "";
  const s = String(v);
  if (/[",\n;]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function toCsv(rows: (string | number | boolean | null | undefined)[][]): string {
  return rows.map((r) => r.map(escapeCsvCell).join(",")).join("\r\n");
}

export async function exportCsv(rows: (string | number | boolean | null | undefined)[][], filename: string) {
  try {
    const csv = "\ufeff" + toCsv(rows); // UTF-8 BOM so Excel detects encoding
    if (Platform.OS === "web") {
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    // Native: write file then share
    const f = new File(Paths.cache, filename.endsWith(".csv") ? filename : `${filename}.csv`);
    try { f.delete(); } catch {}
    f.create();
    f.write(csv);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(f.uri, {
        mimeType: "text/csv",
        dialogTitle: filename,
        UTI: "public.comma-separated-values-text",
      });
    } else {
      Alert.alert("CSV generated", f.uri);
    }
  } catch (e: any) {
    if (Platform.OS === "web") {
      alert("CSV export failed: " + (e?.message || e));
    } else {
      Alert.alert("CSV export failed", String(e?.message || e));
    }
  }
}
