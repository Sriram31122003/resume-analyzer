const fs = require('fs');
// Require lib/pdf-parse.js directly to avoid index.js debug code
// that attempts to read ./test/data/05-versions-space.pdf in some runtimes.
const pdf = require('pdf-parse/lib/pdf-parse.js');

const PDF_MAGIC_HEADER = Buffer.from('%PDF-');

const hasPdfHeader = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < PDF_MAGIC_HEADER.length) {
    return false;
  }
  // PDF spec allows header within the first 1024 bytes of the file.
  return buffer.subarray(0, 1024).includes(PDF_MAGIC_HEADER);
};

const normalizeExtractedText = (rawText = '') =>
  String(rawText || '')
    .replace(/\r\n?/g, '\n')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '')
    .replace(/\uFB01/g, 'fi')
    .replace(/\uFB02/g, 'fl')
    .replace(/\uFB00/g, 'ff')
    .replace(/\uFB03/g, 'ffi')
    .replace(/\uFB04/g, 'ffl')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n');

/**
 * Spacing-aware page renderer for pdf-parse.
 * The default renderer concatenates adjacent text items with no space,
 * which can merge tokens on the same baseline (e.g. "Skills:JavaScriptPython").
 */
const renderPageWithSpacing = (pageData) => {
  const renderOptions = {
    normalizeWhitespace: true,
    disableCombineTextItems: false
  };

  return pageData.getTextContent(renderOptions).then((textContent) => {
    let lastY = null;
    let lastEndX = null;
    let text = '';

    for (const item of textContent.items) {
      const str = typeof item.str === 'string' ? item.str : '';
      if (!str) continue;

      const x = Array.isArray(item.transform) ? item.transform[4] : null;
      const y = Array.isArray(item.transform) ? item.transform[5] : null;
      const width = typeof item.width === 'number' ? item.width : 0;

      if (lastY === null) {
        text += str;
      } else if (y !== null && Math.abs(y - lastY) > 2) {
        text += `\n${str}`;
      } else {
        const needsSpace =
          text.length > 0 &&
          !/\s$/.test(text) &&
          !/^\s/.test(str) &&
          (x === null || lastEndX === null || x - lastEndX > 1.5);
        text += needsSpace ? ` ${str}` : str;
      }

      lastY = y;
      lastEndX = x !== null ? x + width : null;
    }

    return text;
  });
};

const toBuffer = (input) => {
  if (Buffer.isBuffer(input)) {
    // Clean copy avoids any unexpected underlying ArrayBuffer pool offset issues.
    return Buffer.from(input);
  }
  if (typeof input === 'string') {
    return fs.readFileSync(input);
  }
  const err = new Error('Invalid PDF input type');
  err.code = 'INVALID_PDF_INPUT';
  throw err;
};

const parsePDFDetailed = async (input) => {
  const dataBuffer = toBuffer(input);

  if (!dataBuffer.length || !hasPdfHeader(dataBuffer)) {
    const err = new Error('Uploaded file does not have a valid PDF header');
    err.code = 'INVALID_PDF_HEADER';
    throw err;
  }

  try {
    const data = await pdf(dataBuffer, {
      pagerender: renderPageWithSpacing,
      max: 0,
      version: 'v1.10.100'
    });

    const text = normalizeExtractedText(data && data.text ? data.text : '');
    return {
      text,
      numPages: data && typeof data.numpages === 'number' ? data.numpages : 0,
      version: data && data.version ? data.version : null
    };
  } catch (error) {
    const wrapped = new Error(`Failed to parse PDF document: ${error.message || 'Unknown parser error'}`);
    wrapped.code = 'PDF_PARSE_ERROR';
    wrapped.causeName = error.name || 'Error';
    throw wrapped;
  }
};

const parsePDF = async (input) => {
  const result = await parsePDFDetailed(input);
  return result.text;
};

module.exports = {
  parsePDF,
  parsePDFDetailed,
  hasPdfHeader,
  normalizeExtractedText
};
