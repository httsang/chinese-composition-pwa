"use client";

import type { EssayRecord } from "@/types/composition";

export async function compressImageFile(
  file: File,
  maxWidth = 1400,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("讀取圖片失敗"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("圖片格式無效"));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, img.height));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildPrintableReportNode(
  record: EssayRecord,
  studentName: string
): HTMLDivElement {
  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "-99999px";
  container.style.top = "0";
  container.style.width = "794px"; // A4 at 96dpi
  container.style.padding = "36px";
  container.style.backgroundColor = "#FAF9F6";
  container.style.color = "#18181B";
  container.style.fontFamily =
    '"PingFang HK", "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  container.style.lineHeight = "1.6";
  container.style.boxSizing = "border-box";

  const dateStr = new Date(record.created_at).toLocaleDateString("zh-HK");
  const breakdown = record.score_breakdown;

  const thumbsHtml =
    record.image_urls && record.image_urls.length > 0
      ? `<div style="margin-bottom:18px;">
          <div style="font-size:13px;font-weight:800;color:#52525B;margin-bottom:8px;">手寫作文原圖縮略圖</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            ${record.image_urls
              .slice(0, 3)
              .map(
                (src) =>
                  `<img src="${src}" crossorigin="anonymous" style="height:130px;border-radius:10px;border:1px solid #D6D3D1;object-fit:cover;" />`
              )
              .join("")}
          </div>
        </div>`
      : "";

  const typosHtml =
    record.typos && record.typos.length > 0
      ? `<div style="margin-top:16px;padding:14px 16px;border-radius:14px;background:#FEF2F2;border:1px solid #FECACA;">
          <div style="font-size:14px;font-weight:800;color:#B91C1C;margin-bottom:8px;">錯別字紅筆通緝清單</div>
          ${record.typos
            .map(
              (t) =>
                `<div style="font-size:13px;margin-bottom:4px;color:#7F1D1D;">
                  • <span style="text-decoration:line-through;font-weight:800;color:#EF4444;">${escapeHtml(t.wrong_char)}</span>
                  → <span style="font-weight:800;color:#059669;">${escapeHtml(t.correct_char)}</span>
                  （${escapeHtml(t.context_phrase)}）${t.explanation ? ` — ${escapeHtml(t.explanation)}` : ""}
                </div>`
            )
            .join("")}
        </div>`
      : "";

  const upgradesHtml =
    record.sentence_upgrades && record.sentence_upgrades.length > 0
      ? `<div style="margin-top:16px;">
          <div style="font-size:14px;font-weight:800;color:#065F46;margin-bottom:8px;">B 級 → A 級段落升級對照表</div>
          ${record.sentence_upgrades
            .map(
              (u) => `
              <div style="margin-bottom:10px;border-radius:14px;border:1px solid #D6D3D1;background:#FFFFFF;padding:12px 14px;">
                <div style="font-size:11px;font-weight:800;color:#047857;margin-bottom:6px;">升級手法：${escapeHtml(u.technique)}</div>
                <div style="font-size:12px;color:#92400E;background:#FFFBEB;padding:8px 10px;border-radius:8px;margin-bottom:6px;">
                  <strong>原句：</strong>${escapeHtml(u.original)}
                </div>
                <div style="font-size:13px;color:#064E3B;background:#ECFDF5;padding:8px 10px;border-radius:8px;">
                  <strong>A 級示範：</strong>${escapeHtml(u.upgraded)}
                </div>
              </div>`
            )
            .join("")}
        </div>`
      : "";

  const bar = (label: string, val: number, max: number, color: string) => {
    const pct = Math.min(100, Math.round((val / max) * 100));
    return `<div style="margin-bottom:8px;">
      <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:3px;">
        <span>${label}</span><span>${val} / ${max}</span>
      </div>
      <div style="height:9px;border-radius:999px;background:#E7E5E4;overflow:hidden;">
        <div style="height:100%;width:${pct}%;background:${color};border-radius:999px;"></div>
      </div>
    </div>`;
  };

  container.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #10B981;padding-bottom:14px;margin-bottom:18px;">
      <div>
        <div style="font-size:12px;font-weight:800;color:#059669;">香港高小呈分試「中文作文闖關特訓」AI 批改報告</div>
        <div style="font-size:24px;font-weight:900;color:#18181B;margin-top:4px;">《${escapeHtml(record.title)}》</div>
        <div style="font-size:12px;color:#52525B;margin-top:2px;">學生：${escapeHtml(studentName)} ｜ 批改日期：${dateStr}</div>
      </div>
      <div style="text-align:center;background:#ECFDF5;border:2px solid #10B981;border-radius:18px;padding:10px 20px;">
        <div style="font-size:11px;font-weight:800;color:#047857;">呈分試總分</div>
        <div style="font-size:34px;font-weight:900;color:#065F46;line-height:1.1;">${record.total_score}<span style="font-size:14px;">/100</span></div>
      </div>
    </div>

    ${thumbsHtml}

    <div style="background:#FFFFFF;border:1px solid #E7E5E4;border-radius:16px;padding:14px 16px;margin-bottom:14px;">
      <div style="font-size:14px;font-weight:800;margin-bottom:10px;color:#18181B;">四維度呈分試得分進度</div>
      ${bar("內容立意", breakdown.content, 40, "#10B981")}
      ${bar("表達與文采", breakdown.expression, 30, "#0EA5E9")}
      ${bar("結構佈局", breakdown.structure, 20, "#F59E0B")}
      ${bar("字體、錯別字與標點", breakdown.punctuation, 10, "#8B5CF6")}
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;">
      <div style="background:#ECFDF5;border:1px solid #A7F3D0;border-radius:14px;padding:12px 14px;">
        <div style="font-size:13px;font-weight:800;color:#065F46;margin-bottom:6px;">亮點與優點</div>
        ${record.strengths.map((s) => `<div style="font-size:12px;color:#064E3B;margin-bottom:4px;">✓ ${escapeHtml(s)}</div>`).join("")}
      </div>
      <div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:14px;padding:12px 14px;">
        <div style="font-size:13px;font-weight:800;color:#92400E;margin-bottom:6px;">重點改進方向</div>
        ${record.improvements.map((s) => `<div style="font-size:12px;color:#78350F;margin-bottom:4px;">▲ ${escapeHtml(s)}</div>`).join("")}
      </div>
    </div>

    ${typosHtml}
    ${upgradesHtml}

    ${
      record.transcribed_text
        ? `<div style="margin-top:16px;background:#FFFFFF;border:1px solid #E7E5E4;border-radius:14px;padding:12px 14px;">
            <div style="font-size:13px;font-weight:800;color:#3F3F46;margin-bottom:6px;">原文轉錄</div>
            <div style="font-size:12px;color:#27272A;white-space:pre-wrap;">${escapeHtml(record.transcribed_text)}</div>
          </div>`
        : ""
    }
  `;

  return container;
}

export async function exportEssayReportPdf(
  record: EssayRecord,
  studentName: string
) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas"),
    import("jspdf"),
  ]);

  const node = buildPrintableReportNode(record, studentName);
  document.body.appendChild(node);

  try {
    const canvas = await html2canvas(node, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#FAF9F6",
    });

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    const safeTitle = record.title.replace(/[\\/:*?"<>|]/g, "_").slice(0, 24);
    pdf.save(`作文批改報告_${safeTitle}.pdf`);
  } finally {
    document.body.removeChild(node);
  }
}

export async function exportEssayReportImage(
  record: EssayRecord,
  studentName: string
) {
  const { default: html2canvas } = await import("html2canvas");
  const node = buildPrintableReportNode(record, studentName);
  document.body.appendChild(node);

  try {
    const canvas = await html2canvas(node, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#FAF9F6",
    });
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    const safeTitle = record.title.replace(/[\\/:*?"<>|]/g, "_").slice(0, 24);
    a.download = `作文批改報告_${safeTitle}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } finally {
    document.body.removeChild(node);
  }
}
