/**
 * Lightweight zero-dependency PDF 1.4 generator for CareerBoost ATS & Match Reports.
 * Works reliably across local Windows and cloud hosting (e.g. Render) without headless browsers.
 */

const sanitizePdfText = (text = '') =>
  String(text)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u20B9/g, 'INR ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');

const wrapLines = (text, maxChars = 88) => {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length > maxChars) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) lines.push(current);
  return lines;
};

const generateATSReportPDF = ({ user, resume, atsAnalysis, topMatches = [] }) => {
  const pageWidth = 595; // A4 pt
  const pageHeight = 842;
  const marginX = 48;
  const maxWidthChars = 86;

  const pages = [];
  let commands = [];
  let cursorY = 790;

  const startNewPage = () => {
    if (commands.length > 0) {
      pages.push(commands.join('\n'));
    }
    commands = [];
    cursorY = 790;
  };

  const ensureSpace = (needed = 24) => {
    if (cursorY - needed < 54) {
      startNewPage();
    }
  };

  const drawText = (text, { size = 10, bold = false, color = '0.06 0.09 0.16', indent = 0, lineHeight = 15 } = {}) => {
    const font = bold ? '/F2' : '/F1';
    const lines = wrapLines(text, Math.max(40, maxWidthChars - Math.floor(indent / 5)));
    for (const line of lines) {
      ensureSpace(lineHeight);
      const safe = sanitizePdfText(line);
      commands.push(`BT ${font} ${size} Tf ${color} rg ${marginX + indent} ${cursorY} Td (${safe}) Tj ET`);
      cursorY -= lineHeight;
    }
  };

  const drawRule = (gapBefore = 4, gapAfter = 12) => {
    cursorY -= gapBefore;
    ensureSpace(16);
    commands.push(`0.88 0.90 0.93 RG 0.8 w ${marginX} ${cursorY} m ${pageWidth - marginX} ${cursorY} l S`);
    cursorY -= gapAfter;
  };

  const drawSectionHeader = (title) => {
    cursorY -= 6;
    ensureSpace(28);
    drawText(title.toUpperCase(), { size: 10, bold: true, color: '0.31 0.27 0.90', lineHeight: 15 });
    drawRule(1, 8);
  };

  // Top Header Band
  commands.push(`0.31 0.27 0.90 rg 0 ${pageHeight - 72} ${pageWidth} 72 re f`);
  commands.push(`BT /F2 17 Tf 1 1 1 rg ${marginX} ${pageHeight - 36} Td (CareerBoost - ATS Resume & Job Match Report) Tj ET`);
  commands.push(`BT /F1 9.5 Tf 0.88 0.91 1 rg ${marginX} ${pageHeight - 54} Td (Generated on ${sanitizePdfText(new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }))}) Tj ET`);
  cursorY = pageHeight - 98;

  // 1. Candidate Information
  drawSectionHeader('1. Candidate Information');
  drawText(`Name: ${user?.name || 'Candidate'}`, { bold: true, size: 10.5 });
  drawText(`Email: ${user?.email || 'N/A'}`, { color: '0.28 0.33 0.41' });
  if (user?.preferredRole || user?.location) {
    drawText(`Target Role: ${user?.preferredRole || 'Not specified'}  |  Location: ${user?.location || 'Not specified'}`, { color: '0.28 0.33 0.41' });
  }
  drawText(`Resume File: ${resume?.fileName || 'N/A'}  |  Parsed Words: ${atsAnalysis?.wordCount || 0}`, { color: '0.28 0.33 0.41' });
  if (user?.employmentStatus?.status === 'Hired') {
    drawText(
      `Employment Status: HIRED at ${user.employmentStatus.companyName} (${user.employmentStatus.jobTitle})`,
      { bold: true, color: '0.02 0.59 0.41' }
    );
  }

  // 2. ATS Resume Score & Breakdown
  drawSectionHeader('2. ATS Compatibility Score');
  drawText(`Overall ATS Score: ${atsAnalysis?.atsScore ?? 0} / 100 (${atsAnalysis?.tier || 'Evaluated'})`, { size: 12, bold: true, color: '0.31 0.27 0.90' });
  const b = atsAnalysis?.breakdown || {};
  drawText(
    `Breakdown -> Keywords: ${b.keywords?.score ?? 0}/${b.keywords?.max ?? 30}  |  Skills: ${b.skills?.score ?? 0}/${b.skills?.max ?? 25}  |  Experience: ${b.experience?.score ?? 0}/${b.experience?.max ?? 20}  |  Education: ${b.education?.score ?? 0}/${b.education?.max ?? 15}  |  Formatting: ${b.formatting?.score ?? 0}/${b.formatting?.max ?? 10}`,
    { size: 9.5, color: '0.28 0.33 0.41' }
  );

  // 3. Job Matching Percentage
  drawSectionHeader('3. Job Matching Summary');
  if (topMatches.length > 0) {
    const avg = Math.round(topMatches.reduce((acc, m) => acc + (m.matchPercentage || 0), 0) / topMatches.length);
    drawText(`Average Match Across ${topMatches.length} Open Roles: ${avg}%`, { bold: true });
    topMatches.slice(0, 5).forEach((m, i) => {
      drawText(`${i + 1}. ${m.job?.title || 'Role'} @ ${m.job?.company || 'Company'} - ${m.matchPercentage}% match`, { indent: 10, size: 9.5 });
    });
  } else {
    drawText('No job match comparisons available yet.', { color: '0.4 0.45 0.55' });
  }

  // 4. Skills Analysis & Missing Skills
  drawSectionHeader('4. Skills & Gap Analysis');
  const available = atsAnalysis?.availableSkills || [];
  const missing = atsAnalysis?.skillGap?.missingSkills || atsAnalysis?.missingKeywords || [];
  drawText(`Extracted Skills (${available.length}): ${available.join(', ') || 'None detected'}`, { size: 9.5 });
  drawText(`High-Demand Missing Skills: ${missing.join(', ') || 'No major gaps detected'}`, { size: 9.5, color: '0.80 0.15 0.15' });

  // 5. Resume Improvement Suggestions
  drawSectionHeader('5. Resume Improvement Suggestions');
  const imp = atsAnalysis?.improvements || {};
  const allSuggestions = [
    ...(imp.summaryImprovements || []),
    ...(imp.weakSections || []),
    ...(imp.missingInformation || []),
    ...(imp.grammarAndFormatting || []),
    ...(imp.skillsImprovements || []),
  ];
  if (allSuggestions.length === 0) {
    drawText('Your resume meets all structural and keyword benchmarks.', { color: '0.02 0.59 0.41' });
  } else {
    allSuggestions.slice(0, 12).forEach((item) => {
      drawText(`- ${item}`, { indent: 8, size: 9.5 });
    });
  }

  // 6. Overall Summary
  drawSectionHeader('6. Overall Analysis Summary');
  drawText(atsAnalysis?.overallSummary || 'Resume analysis complete.', { size: 10 });

  startNewPage(); // Flush final page

  // Assemble valid PDF objects (1: Catalog, 2: Pages, 3: Helvetica, 4: Helvetica-Bold, then per-page + content objects)
  const objects = [];
  const pageObjIds = [];
  let nextId = 5;

  for (const streamContent of pages) {
    const pageId = nextId++;
    const contentId = nextId++;
    pageObjIds.push({ pageId, contentId, streamContent });
  }

  objects[1] = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
  objects[2] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((p) => `${p.pageId} 0 R`).join(' ')}] /Count ${pageObjIds.length} >>\nendobj\n`;
  objects[3] = '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n';
  objects[4] = '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n';

  for (const p of pageObjIds) {
    const streamBytes = Buffer.byteLength(p.streamContent, 'utf8');
    objects[p.pageId] = `${p.pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${p.contentId} 0 R >>\nendobj\n`;
    objects[p.contentId] = `${p.contentId} 0 obj\n<< /Length ${streamBytes} >>\nstream\n${p.streamContent}\nendstream\nendobj\n`;
  }

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 1; i < objects.length; i++) {
    offsets[i] = Buffer.byteLength(pdf, 'utf8');
    pdf += objects[i];
  }

  const xrefStart = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return Buffer.from(pdf, 'utf8');
};

module.exports = {
  generateATSReportPDF,
};
