const PDFDocument = require('pdfkit');

const COMPANY = {
  name: 'SRI PALANI ANDAVAR TEX',
  address: 'No. 7/102, PUDHUPALAYAM (Po), Avinashi (Tk.) - 641 654, Tirupur (Dt.)',
  phones: 'Cell: 97883 48217, 97502 74085',
  pan: 'PAN: EGCPS5385A'
};

function streamPdf(res, filename, draw) {
  const doc = new PDFDocument({ margin: 35, size: 'A4' });

  doc.on('error', (err) => {
    console.error('PDFDocument stream error:', err);
  });

  try {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    doc.pipe(res);
    draw(doc);
    doc.end();
  } catch (err) {
    try {
      doc.unpipe(res);
      doc.end();
    } catch (_) {}
    if (!res.headersSent) {
      res.removeHeader('Content-Type');
      res.removeHeader('Content-Disposition');
    }
    throw err;
  }
}

/**
 * Draws the enterprise header matching Sri Palani Andavar Tex delivery slip
 */
function drawEnterpriseHeader(doc, { title, docNumber, date, challanNo, poNo }) {
  // Top Info Bar (PAN & Phone)
  doc.fontSize(8).font('Helvetica-Bold').fillColor('#475569').text(COMPANY.pan, 35, 30);
  doc.fontSize(8).font('Helvetica-Bold').fillColor('#475569').text(COMPANY.phones, 320, 30, { align: 'right', width: 240 });

  // Company Name
  doc.fontSize(16).font('Helvetica-Bold').fillColor('#0f3b5c').text(COMPANY.name, 35, 44);

  // Address
  doc.fontSize(8.5).font('Helvetica').fillColor('#334155').text(COMPANY.address, 35, 64, { width: 330 });

  // Right Title Box (Delivery Challan / Order Production Sheet)
  const boxX = 375;
  const boxY = 44;
  const boxW = 185;
  const boxH = 46;

  doc.rect(boxX, boxY, boxW, boxH).lineWidth(1).fillAndStroke('#f8fafc', '#94a3b8');
  doc.fontSize(11).font('Helvetica-Bold').fillColor('#0f3b5c').text(title.toUpperCase(), boxX, boxY + 6, { align: 'center', width: boxW });

  const formattedDate = date ? new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : new Date().toLocaleDateString('en-IN');
  doc.fontSize(8.5).font('Helvetica').fillColor('#1e293b').text(`No. : ${docNumber || '-'}   |   Date: ${formattedDate}`, boxX, boxY + 24, { align: 'center', width: boxW });

  // Horizontal divider
  doc.moveTo(35, 96).lineTo(560, 96).lineWidth(1).strokeColor('#cbd5e1').stroke();
  doc.y = 104;
}

/**
 * Draws a clean metadata box (To M/s. details, Order Ref, PO No, etc.)
 */
function drawPartyDetails(doc, { partyName, address, phone, extraLeft = [], extraRight = [] }) {
  const startY = doc.y;
  const boxW = 525;
  const boxH = 68;

  doc.rect(35, startY, boxW, boxH).lineWidth(0.75).fillAndStroke('#ffffff', '#e2e8f0');

  // Left side: To M/s.
  doc.fontSize(8).font('Helvetica-Bold').fillColor('#64748b').text('TO M/S.:', 45, startY + 8);
  doc.fontSize(11).font('Helvetica-Bold').fillColor('#0f172a').text(partyName || 'Valued Client', 45, startY + 20);

  let currentLeftY = startY + 36;
  if (address) {
    doc.fontSize(8).font('Helvetica').fillColor('#475569').text(address, 45, currentLeftY, { width: 250, ellipsis: true });
    currentLeftY += 12;
  }
  if (phone) {
    doc.fontSize(8).font('Helvetica').fillColor('#475569').text(`Phone: ${phone}`, 45, currentLeftY);
  }
  extraLeft.forEach((line) => {
    doc.fontSize(8).font('Helvetica').fillColor('#475569').text(line, 45, currentLeftY);
    currentLeftY += 12;
  });

  // Right side: Order & Challan references
  let currentRightY = startY + 10;
  extraRight.forEach(({ label, value, highlight }) => {
    doc.fontSize(8).font('Helvetica-Bold').fillColor('#64748b').text(`${label}:`, 320, currentRightY, { width: 90 });
    doc.fontSize(8.5)
      .font(highlight ? 'Helvetica-Bold' : 'Helvetica')
      .fillColor(highlight ? '#0f766e' : '#0f172a')
      .text(value || '-', 415, currentRightY, { width: 135 });
    currentRightY += 14;
  });

  doc.y = startY + boxH + 12;
}

/**
 * Draws a professional tabular grid with borders
 */
function drawTable(doc, { columns, rows, totals }) {
  const startX = 35;
  const totalWidth = 525;
  let currentY = doc.y;

  // Header row
  const headerHeight = 22;
  doc.rect(startX, currentY, totalWidth, headerHeight).fillAndStroke('#0f3b5c', '#0f3b5c');

  let colX = startX;
  doc.font('Helvetica-Bold').fontSize(8).fillColor('#ffffff');
  columns.forEach((col) => {
    const pad = 4;
    doc.text(col.title.toUpperCase(), colX + pad, currentY + 6, {
      width: col.width - pad * 2,
      align: col.align || 'left'
    });
    colX += col.width;
  });

  currentY += headerHeight;

  // Body rows
  doc.font('Helvetica').fontSize(8.5);
  rows.forEach((row, rowIdx) => {
    const rowHeight = 22;
    const bg = rowIdx % 2 === 0 ? '#ffffff' : '#f8fafc';
    doc.rect(startX, currentY, totalWidth, rowHeight).fillAndStroke(bg, '#e2e8f0');

    colX = startX;
    columns.forEach((col) => {
      const pad = 4;
      const val = row[col.key] != null ? String(row[col.key]) : '-';
      doc.fillColor('#1e293b').text(val, colX + pad, currentY + 6, {
        width: col.width - pad * 2,
        align: col.align || 'left'
      });
      colX += col.width;
    });

    currentY += rowHeight;
  });

  // Totals row
  if (totals) {
    const totHeight = 24;
    doc.rect(startX, currentY, totalWidth, totHeight).fillAndStroke('#f1f5f9', '#94a3b8');
    colX = startX;
    doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#0f172a');
    columns.forEach((col) => {
      const pad = 4;
      const val = totals[col.key] != null ? String(totals[col.key]) : '';
      doc.text(val, colX + pad, currentY + 7, {
        width: col.width - pad * 2,
        align: col.align || 'left'
      });
      colX += col.width;
    });
    currentY += totHeight;
  }

  doc.y = currentY + 12;
}

/**
 * Draws Receiving summary badges (e.g. Fresh Box, Fresh Loose, Seconds)
 */
function drawReceivingSummary(doc, items = []) {
  const startX = 35;
  const startY = doc.y;
  const boxW = 525;
  const boxH = 40;

  doc.rect(startX, startY, boxW, boxH).lineWidth(0.75).fillAndStroke('#f8fafc', '#cbd5e1');
  doc.fontSize(8).font('Helvetica-Bold').fillColor('#475569').text('RECEIVING SUMMARY:', startX + 10, startY + 6);

  const itemWidth = Math.floor((boxW - 20) / Math.max(1, items.length));
  items.forEach((it, idx) => {
    const x = startX + 10 + idx * itemWidth;
    doc.fontSize(7.5).font('Helvetica').fillColor('#64748b').text(it.label.toUpperCase(), x, startY + 18);
    doc.fontSize(10).font('Helvetica-Bold').fillColor('#0f3b5c').text(it.value || '—', x, startY + 28);
  });

  doc.y = startY + boxH + 15;
}

/**
 * Draws dual bottom signatures (Party & Sri Palani Andavar Tex)
 */
function drawDualSignatures(doc, leftLabel = "Party's Signature", rightLabel = 'For SRI PALANI ANDAVAR TEX') {
  const sigY = Math.max(doc.y + 20, 710);
  doc.fontSize(8.5).font('Helvetica').fillColor('#1e293b');

  // Left
  doc.moveTo(45, sigY).lineTo(200, sigY).lineWidth(0.75).strokeColor('#64748b').stroke();
  doc.text(leftLabel, 45, sigY + 6);

  // Right
  doc.moveTo(370, sigY).lineTo(545, sigY).lineWidth(0.75).strokeColor('#64748b').stroke();
  doc.font('Helvetica-Bold').text(rightLabel, 370, sigY + 6);
  doc.font('Helvetica').fontSize(7.5).fillColor('#64748b').text('(Authorized Signatory)', 370, sigY + 18);
}

// Backward-compatibility wrapper for legacy header calls
function header(doc, title, subtitle) {
  drawEnterpriseHeader(doc, { title, docNumber: subtitle, date: new Date() });
}

module.exports = {
  COMPANY,
  streamPdf,
  header,
  drawEnterpriseHeader,
  drawPartyDetails,
  drawTable,
  drawReceivingSummary,
  drawDualSignatures
};
