const QUOTATION_TEMPLATE_URL = "docs/powershine-template.pdf?v=35-20261105";

// Channel Partner Code: the "CP-" prefix is fixed; dealers only type what follows it.
const CP_PREFIX = "CP-";
const CP_CODE_MAX_LENGTH = 5;

function toggleOther(inputId) {
  const input = document.getElementById(inputId);
  if (!input) return;

  const radios = document.querySelectorAll('input[type="radio"]');
  let show = false;

  radios.forEach((r) => {
    if (r.checked && (r.value === "Other" || r.value === "Range")) {
      if (inputId.includes("panelBrand") && r.name === "panelBrand")
        show = r.value === "Other";
      if (inputId.includes("invBrand") && r.name === "invBrand") show = true;
      if (inputId === "subsidyOther" && r.name === "subsidy")
        show = r.value === "Other";
      if (inputId === "subsidyRange" && r.name === "subsidy")
        show = r.value === "Range";
    }
  });

  const container =
    inputId === "subsidyRange" ? input.closest(".subsidy-range-input") : null;
  input.style.display = show ? "block" : "none";
  (container || input).style.display = show
    ? container
      ? "flex"
      : "block"
    : "none";
  input.required = show;
  if (!show) {
    input.value = "";
    if (inputId === "subsidyRange") {
      const warning = document.getElementById("subsidyRangeWarning");
      if (warning) warning.hidden = true;
    }
  }
}

function validateSubsidyRange(input) {
  const warning = document.getElementById("subsidyRangeWarning");
  const value = Number(input?.value);
  const invalid = input?.value !== "" &&
    (!Number.isFinite(value) || value < 95000 || value > 98000);

  if (invalid) {
    input.value = "";
    if (warning) warning.hidden = false;
  } else if (warning) {
    warning.hidden = true;
  }

  if (typeof calcResidential === "function") calcResidential();
}

function formatINR(num) {
  if (isNaN(num) || num === null || num === undefined) return "—";
  return (
    "₹ " +
    Number(num).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })
  );
}

function getRadioValue(name) {
  const el = document.querySelector(`input[name="${name}"]:checked`);
  return el ? el.value : "";
}

function setTodayDate() {
  const dateInputs = document.querySelectorAll('input[type="date"]');
  const today = new Date().toISOString().split("T")[0];
  dateInputs.forEach((input) => {
    if (!input.value) input.value = today;
  });
}

function formatDateForPdf(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function addDaysToDate(value, days) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  date.setDate(date.getDate() + days);
  return date.toISOString().split("T")[0];
}

function sanitizeFileName(value) {
  return (
    String(value || "Customer")
      .trim()
      .replace(/[^a-zA-Z0-9-_]+/g, "_")
      .replace(/^_+|_+$/g, "") || "Customer"
  );
}

function restrictInputToDigits(inputId, maxLength) {
  const input = document.getElementById(inputId);
  if (!input) return;

  input.addEventListener("input", () => {
    input.value = input.value.replace(/\D/g, "").slice(0, maxLength);
  });
}

function restrictInputToName(inputId, maxLength = 20) {
  const input = document.getElementById(inputId);
  if (!input) return;

  function validateName() {
    const value = input.value.trim();
    const hasLetter = /\p{L}/u.test(value);
    const hasInvalidCharacter = /[^\p{L} ]/u.test(value);
    input.setCustomValidity(
      value && (!hasLetter || hasInvalidCharacter)
        ? "Enter a name using letters and spaces only."
        : "",
    );
  }

  input.addEventListener("input", () => {
    input.value = input.value.replace(/[^\p{L} ]/gu, "").slice(0, maxLength);
    validateName();
  });
  input.addEventListener("blur", validateName);
  input.value = input.value.replace(/[^\p{L} ]/gu, "").slice(0, maxLength);
  validateName();
}

// Locks the "CP-" prefix in the Channel Partner Code input (residential + commercial).
function lockChannelPartnerPrefix() {
  const input = document.getElementById("channelPartnerCode");
  if (!input) return;
  const len = CP_PREFIX.length;

  function enforcePrefix() {
    const currentValue = input.value;
    const suffix = currentValue.toUpperCase().startsWith(CP_PREFIX)
      ? currentValue.slice(len)
      : currentValue.replace(/^C?P?-?/i, "");
    const v =
      CP_PREFIX + suffix.replace(/\D/g, "").slice(0, CP_CODE_MAX_LENGTH);
    if (v !== input.value) input.value = v;
  }

  function clearCodeError() {
    const error = document.getElementById("channelPartnerCodeError");
    if (error) {
      error.textContent = "";
      error.hidden = true;
    }
    input.removeAttribute("aria-invalid");
  }

  function caretAfterPrefix() {
    if (input.selectionStart < len) {
      input.setSelectionRange(len, Math.max(len, input.selectionEnd));
    }
  }

  input.addEventListener("keydown", (e) => {
    const s = input.selectionStart;
    const en = input.selectionEnd;
    if (e.key === "Backspace" && s <= len && en <= len)
      return e.preventDefault();
    if (e.key === "Delete" && s < len) return e.preventDefault();
    if (e.key === "Home") {
      e.preventDefault();
      input.setSelectionRange(len, len);
      return;
    }
    // Typing while the selection covers the prefix: shrink selection so the prefix survives
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && s < len) {
      input.setSelectionRange(len, Math.max(len, en));
    }
  });

  input.addEventListener("input", () => {
    enforcePrefix();
    validateChannelPartnerCode();
  });
  input.addEventListener("paste", () => setTimeout(enforcePrefix, 0));
  input.addEventListener("focus", () => setTimeout(caretAfterPrefix, 0));
  input.addEventListener("click", caretAfterPrefix);
  input.addEventListener("select", caretAfterPrefix);
  input.addEventListener("cut", (e) => {
    if (input.selectionStart < len) e.preventDefault();
  });

  input.closest("form")?.addEventListener("reset", () => {
    setTimeout(() => {
      enforcePrefix();
      clearCodeError();
    }, 0);
  });

  enforcePrefix();
}

// Returns true when the Channel Partner Code is acceptable; otherwise shows an inline error.
function validateChannelPartnerCode() {
  const input = document.getElementById("channelPartnerCode");
  if (!input) return true;
  const cp = input.value.trim();
  let message = "";

  if (!cp.startsWith(CP_PREFIX)) {
    message = `Channel Partner Code must start with ${CP_PREFIX}.`;
  } else if (!/^CP-\d{0,5}$/.test(cp)) {
    message = "Enter digits only after CP-.";
  } else if (input.required && cp === CP_PREFIX) {
    message = "Please enter the numeric code after CP-.";
  }

  const error = document.getElementById("channelPartnerCodeError");
  if (error) {
    error.textContent = message;
    error.hidden = !message;
  }

  if (message) {
    input.setAttribute("aria-invalid", "true");
    input.focus();
    return false;
  }

  input.removeAttribute("aria-invalid");
  return true;
}

function syncQuotationCreator() {
  // Quotation creator details are intentionally manual fields.
  // Keep this function for backwards-compatible page reset handlers, but do not
  // copy customer details into the creator fields.
  return true;
}

function createQuotationId(prefix = "PSE") {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
    String(now.getSeconds()).padStart(2, "0"),
  ].join("");

  return `${prefix}-${stamp}`;
}

function pdfFontSafeText(pdfDoc, text, font) {
  const unsupportedCharacters =
    pdfDoc.__unsupportedTextCharacters ||
    (pdfDoc.__unsupportedTextCharacters = new Set());

  return Array.from(String(text ?? ""), (character) => {
    if (character === "₹" && pdfDoc.__rupeeGlyph) return character;

    try {
      font.encodeText(character);
      return character;
    } catch (error) {
      if (!error.message?.includes("WinAnsi cannot encode")) throw error;
      unsupportedCharacters.add(character);
      return "?";
    }
  }).join("");
}

function pdfTextWidth(pdfDoc, font, text, size) {
  const source = pdfFontSafeText(pdfDoc, text, font);
  return (
    font.widthOfTextAtSize(source.replace(/₹/g, "Rs."), size) +
    (source.includes("₹") ? size * 0.05 : 0)
  );
}

function drawPdfTextLine(pdfDoc, page, text, x, y, options = {}) {
  const { size = 9, bold = false, color = [0.12, 0.12, 0.12] } = options;
  const font = pdfDoc.__fonts[bold ? "bold" : "regular"];
  const source = String(text ?? "");
  const rgb = PDFLib.rgb(...color);

  if (!source.includes("₹") || !pdfDoc.__rupeeGlyph) {
    const safeSource = pdfFontSafeText(pdfDoc, source, font);
    page.drawText(safeSource, { x, y, size, font, color: rgb });
    return font.widthOfTextAtSize(safeSource, size);
  }

  let cursorX = x;
  const parts = source.split("₹");
  parts.forEach((part, index) => {
    if (index > 0) {
      const glyphHeight = Math.max(7, size * 1.05);
      const glyphWidth = Math.max(5, size * 0.66);
      page.drawImage(pdfDoc.__rupeeGlyph, {
        x: cursorX,
        y: y - glyphHeight * 0.12,
        width: glyphWidth,
        height: glyphHeight,
      });
      cursorX += glyphWidth + size * 0.08;
    }

    if (part) {
      const safePart = pdfFontSafeText(pdfDoc, part, font);
      page.drawText(safePart, { x: cursorX, y, size, font, color: rgb });
      cursorX += font.widthOfTextAtSize(safePart, size);
    }
  });

  return cursorX - x;
}

function pdfText(pdfDoc, page, text, x, y, options = {}) {
  const {
    size = 9,
    bold = false,
    color = [0.12, 0.12, 0.12],
    maxWidth,
    lineHeight = size + 2,
  } = options;

  const font = pdfDoc.__fonts[bold ? "bold" : "regular"];
  const rgb = PDFLib.rgb(...color);
  const source = String(text ?? "");

  if (maxWidth) {
    const lines = [];

    source.split("\n").forEach((paragraph) => {
      const words = paragraph.trim() ? paragraph.trim().split(/\s+/) : [""];
      let line = "";

      for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (!line || pdfTextWidth(pdfDoc, font, candidate, size) <= maxWidth) {
          line = candidate;
        } else {
          lines.push(line);
          line = word;
        }
      }

      if (line || !paragraph.trim()) lines.push(line);
    });

    lines.forEach((lineText, index) => {
      if (!lineText) return;
      drawPdfTextLine(pdfDoc, page, lineText, x, y - index * lineHeight, {
        size,
        bold,
        color,
      });
    });

    return y - Math.max(0, lines.length - 1) * lineHeight;
  }

  drawPdfTextLine(pdfDoc, page, source, x, y, { size, bold, color });
  return y;
}

function pdfRightText(pdfDoc, page, text, rightX, y, options = {}) {
  const { size = 9, bold = false, color = [0.12, 0.12, 0.12] } = options;

  const source = String(text ?? "");
  const font = pdfDoc.__fonts[bold ? "bold" : "regular"];
  const width = pdfTextWidth(pdfDoc, font, source, size);
  drawPdfTextLine(pdfDoc, page, source, rightX - width, y, {
    size,
    bold,
    color,
  });
}

// Draw a value inside a fixed table column. The font is reduced slightly
// when necessary so a long amount can never cross into the previous column.
function pdfColumnText(pdfDoc, page, text, bounds, y, options = {}) {
  const {
    size = 7.2,
    minSize = 5.8,
    bold = false,
    color = [0.12, 0.12, 0.12],
    align = "right",
  } = options;

  const source = String(text ?? "");
  const font = pdfDoc.__fonts[bold ? "bold" : "regular"];
  const available = Math.max(1, bounds.right - bounds.left);
  let drawSize = size;
  const measure = (value) => pdfTextWidth(pdfDoc, font, value, drawSize);

  while (drawSize > minSize && measure(source) > available) {
    drawSize -= 0.2;
  }

  const textWidth = measure(source);
  let x;
  if (align === "center") {
    x = bounds.left + Math.max(0, (available - textWidth) / 2);
  } else if (align === "left") {
    x = bounds.left;
  } else {
    x = bounds.right - textWidth;
  }

  drawPdfTextLine(pdfDoc, page, source, x, y, {
    size: drawSize,
    bold,
    color,
  });
}

function pdfCoverRect(page, x, y, width, height, color = [1, 1, 1]) {
  page.drawRectangle({
    x,
    y,
    width,
    height,
    color: PDFLib.rgb(...color),
  });
}

// Cache the quotation template and footer assets for the lifetime of this page.
// The template is pre-compressed for web delivery, so Preview does not need
// to download a large multi-megabyte PDF on the first click.
let quotationTemplateBytesPromise = null;

function loadQuotationTemplate() {
  if (!quotationTemplateBytesPromise) {
    quotationTemplateBytesPromise = fetch(QUOTATION_TEMPLATE_URL, {
      cache: "no-store",
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(
            `Unable to load quotation template (${response.status}).`,
          );
        }
        return response.arrayBuffer();
      })
      .catch((error) => {
        quotationTemplateBytesPromise = null;
        throw error;
      });
  }

  return quotationTemplateBytesPromise;
}

async function createTemplatePdf() {
  const templateBytes = await loadQuotationTemplate();
  const pdfDoc = await PDFLib.PDFDocument.load(templateBytes);

  pdfDoc.__fonts = {
    regular: await pdfDoc.embedFont(PDFLib.StandardFonts.Helvetica),
    bold: await pdfDoc.embedFont(PDFLib.StandardFonts.HelveticaBold),
  };

  // The PDF template uses the Indian Rupee symbol. pdf-lib's standard
  // WinAnsi fonts cannot encode U+20B9, so render only the rupee glyph
  // as a tiny transparent PNG using the browser's Unicode font support.
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = "#222222";
  ctx.font = "bold 108px Arial, Noto Sans, sans-serif";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("₹", 6, 104);
  pdfDoc.__rupeeGlyph = await pdfDoc.embedPng(canvas.toDataURL("image/png"));

  return pdfDoc;
}

function drawCoverPage(pdfDoc, data) {
  const page = pdfDoc.getPage(0);
  const { height } = page.getSize();

  const orange = [0.91, 0.4, 0.0];
  const black = [0.04, 0.04, 0.04];
  const white = [1, 1, 1];

  // The new powershine-template.pdf already contains the "Roof Top Solar
  // Quotation" title, the company name/address, the divider line and the
  // footer. Only the customer-specific values are written on top of it.

  // Cover customer block (white panel): Full Name and City.
  const customerName = String(data.customerName || "Customer").trim();
  const coverCity = String(data.city || data.coverLocation || "—").trim();

  const coverValueX = 390;
  const customerNameBottomY = height - 365;

  pdfText(pdfDoc, page, customerName, coverValueX, customerNameBottomY, {
    size: 18,
    bold: true,
    color: black,
    maxWidth: 165,
    lineHeight: 22,
  });

  pdfText(pdfDoc, page, coverCity, coverValueX, customerNameBottomY - 58, {
    size: 12,
    color: black,
    maxWidth: 165,
    lineHeight: 15,
  });

  // Bottom orange panel: quotation details below the template's divider line.
  const coverInfoX = 340;
  const coverInfoWidth = 220;
  const infoSize = 10;

  [
    [`ID : ${data.quotationId}`, 118],
    [`Date : ${formatDateForPdf(data.date)}`, 96],
    [`By : ${data.createdBy || "—"}`, 74],
    [`Plant Capacity : ${data.capacity || "—"}`, 52],
  ].forEach(([text, y]) => {
    pdfText(pdfDoc, page, text, coverInfoX, y, {
      size: infoSize,
      bold: true,
      color: white,
      maxWidth: coverInfoWidth,
    });
  });
}

function drawQuotationPage(pdfDoc, data) {
  const page = pdfDoc.getPage(3);
  const { width, height } = page.getSize();

  const orange = [0.91, 0.4, 0.0];
  const darkOrange = [0.78, 0.28, 0.0];
  const dark = [0.08, 0.08, 0.08];
  const muted = [0.35, 0.35, 0.35];
  const white = [1, 1, 1];
  const light = [0.985, 0.985, 0.985];
  const border = [0.84, 0.84, 0.84];

  // Page 4 of powershine-template.pdf is the blank quotation page. All
  // dealer-entered quotation data is rendered here in a controlled layout.

  // ---------------------------------------------------------------
  // QUOTATION HEADING
  // ---------------------------------------------------------------
  const quotationTitle = "Quotation";
  const quotationTitleSize = 20;
  const titleWidth = pdfDoc.__fonts.bold.widthOfTextAtSize(
    quotationTitle,
    quotationTitleSize,
  );
  const titleY = height - 88;

  pdfText(pdfDoc, page, quotationTitle, (width - titleWidth) / 2, titleY, {
    size: quotationTitleSize,
    bold: true,
    color: orange,
  });

  // Deliberate top/bottom spacing around the Quotation heading.
  const dividerY = titleY - 24;
  page.drawLine({
    start: { x: 28, y: dividerY },
    end: { x: width - 28, y: dividerY },
    thickness: 0.8,
    color: PDFLib.rgb(...border),
  });

  const infoTop = dividerY - 22;
  const infoBottom = 625;

  page.drawLine({
    start: { x: 205, y: infoBottom },
    end: { x: 205, y: infoTop },
    thickness: 0.5,
    color: PDFLib.rgb(...border),
  });
  page.drawLine({
    start: { x: 375, y: infoBottom },
    end: { x: 375, y: infoTop },
    thickness: 0.5,
    color: PDFLib.rgb(...border),
  });

  // ---------------------------------------------------------------
  // FROM — company information
  // ---------------------------------------------------------------
  pdfText(pdfDoc, page, "From", 34, infoTop - 8, {
    size: 10,
    bold: true,
    color: orange,
  });
  pdfText(
    pdfDoc,
    page,
    data.companyName || "POWERSHINE ENERGY",
    34,
    infoTop - 23,
    {
      size: 10,
      bold: true,
      color: darkOrange,
      maxWidth: 155,
      lineHeight: 12,
    },
  );
  pdfText(
    pdfDoc,
    page,
    data.companyAddress || "PowerShine Energy",
    34,
    infoTop - 48,
    {
      size: 8.8,
      color: dark,
      maxWidth: 155,
      lineHeight: 10.5,
    },
  );

  // ---------------------------------------------------------------
  // BILL TO — dealer form data; GST intentionally omitted
  // ---------------------------------------------------------------
  pdfText(pdfDoc, page, "Bill To", 220, infoTop - 8, {
    size: 10,
    bold: true,
    color: orange,
  });

  let billY = infoTop - 25;
  if (data.customerBusinessName) {
    billY =
      pdfText(pdfDoc, page, data.customerBusinessName, 220, billY, {
        size: 10.0,
        bold: true,
        color: dark,
        maxWidth: 140,
        lineHeight: 11,
      }) - 13;
  }

  billY =
    pdfText(pdfDoc, page, data.customerName || "—", 220, billY, {
      size: 9.4,
      bold: true,
      color: dark,
      maxWidth: 140,
      lineHeight: 11,
    }) - 13;

  billY =
    pdfText(
      pdfDoc,
      page,
      data.customerAddress || data.city || "—",
      220,
      billY,
      {
        size: 8.8,
        color: dark,
        maxWidth: 140,
        lineHeight: 10,
      },
    ) - 13;

  pdfText(
    pdfDoc,
    page,
    `Mobile : ${data.mobile || data.contactNo || "—"}`,
    220,
    billY,
    {
      size: 8.8,
      color: dark,
      maxWidth: 140,
    },
  );

  // ---------------------------------------------------------------
  // QUOTATION META — creator details are taken directly from the form's
  // customer name + customer/contact number. Partner code is entered manually by the dealer.
  // ---------------------------------------------------------------
  const metaX = 390;
  const metaValueX = 482;
  const meta = [
    ["Date:", formatDateForPdf(data.date)],
    ["Expiry Date:", data.expiryDate ? formatDateForPdf(data.expiryDate) : "—"],
    ["Estimate#:", data.quotationId],
    ["Created by:", data.createdBy || "—"],
    ["Contact:", data.creatorMobile || "—"],
    [
      "Channel Partner Code:",
      data.channelPartnerCode && data.channelPartnerCode !== CP_PREFIX
        ? data.channelPartnerCode
        : "—",
    ],
  ];

  meta.forEach(([label, value], index) => {
    const y = infoTop - 8 - index * 18;
    pdfText(pdfDoc, page, label, metaX, y, {
      size: 8.1,
      bold: true,
      color: orange,
    });
    pdfColumnText(
      pdfDoc,
      page,
      String(value || "—"),
      {
        left: metaValueX,
        right: width - 34,
      },
      y,
      {
        size: 8.1,
        minSize: 6.6,
        color: dark,
        align: "left",
      },
    );
  });

  // ---------------------------------------------------------------
  // QUOTATION TABLE — GST/CGST/SGST intentionally omitted.
  // Row heights are calculated from the amount of detail text so form data
  // never runs into the next row or gets hidden behind the summary/footer.
  // ---------------------------------------------------------------
  const tableX = 28;
  const tableY = 580;
  const tableW = width - 56;
  const headerH = 22;

  const rows = (data.rows || []).slice(0, 4);
  const rowHeights = rows.map((row) => {
    const detailLines = String(row.detail || "").split("\n").length;
    return Math.min(112, Math.max(72, 62 + detailLines * 9));
  });

  page.drawRectangle({
    x: tableX,
    y: tableY,
    width: tableW,
    height: headerH,
    color: PDFLib.rgb(...orange),
  });

  // Keep each value directly under the matching table heading.
  // Qty is centered; money columns use the same right edge for their
  // headings and values so the spacing stays consistent for every row.
  // Fixed numeric columns. Each column has its own left/right boundary so
  // Qty can never touch Rate, even when the quantity contains a unit such as
  // "7.20 kW" and the rate contains a long currency amount.
  const cols = {
    no: 34,
    desc: 58,
    descMaxWidth: 214,
    qty: { left: 282, right: 338 },
    rate: { left: 347, right: 414 },
    discount: { left: 425, right: 493 },
    total: { left: 504, right: width - 30 },
  };

  const headerY = tableY + 7;
  pdfText(pdfDoc, page, "#", cols.no, headerY, {
    size: 8.4,
    bold: true,
    color: white,
  });
  pdfText(pdfDoc, page, "Item & Description", cols.desc, headerY, {
    size: 8.4,
    bold: true,
    color: white,
  });

  pdfColumnText(pdfDoc, page, "Qty", cols.qty, headerY, {
    size: 8.4,
    bold: true,
    color: white,
    align: "center",
  });
  pdfColumnText(pdfDoc, page, "Rate", cols.rate, headerY, {
    size: 8.4,
    bold: true,
    color: white,
    align: "right",
  });
  pdfColumnText(pdfDoc, page, "Discount", cols.discount, headerY, {
    size: 8.4,
    bold: true,
    color: white,
    align: "right",
  });
  pdfColumnText(pdfDoc, page, "Total", cols.total, headerY, {
    size: 8.4,
    bold: true,
    color: white,
    align: "right",
  });

  let currentY = tableY;

  rows.forEach((row, index) => {
    const rowHeight = rowHeights[index];
    currentY -= rowHeight;

    page.drawRectangle({
      x: tableX,
      y: currentY,
      width: tableW,
      height: rowHeight,
      color: index % 2 === 0 ? PDFLib.rgb(...white) : PDFLib.rgb(...light),
      borderColor: PDFLib.rgb(...border),
      borderWidth: 0.5,
    });

    pdfText(
      pdfDoc,
      page,
      String(index + 1),
      cols.no,
      currentY + rowHeight - 17,
      {
        size: 8.0,
        color: dark,
      },
    );

    pdfText(
      pdfDoc,
      page,
      row.description || "—",
      cols.desc,
      currentY + rowHeight - 16,
      {
        size: 10.0,
        bold: true,
        color: dark,
        maxWidth: cols.descMaxWidth,
        lineHeight: 11.5,
      },
    );

    pdfText(
      pdfDoc,
      page,
      row.detail || "",
      cols.desc,
      currentY + rowHeight - 31,
      {
        size: 9.0,
        color: muted,
        maxWidth: cols.descMaxWidth,
        lineHeight: 10,
      },
    );

    const cellY = currentY + rowHeight - 16;

    pdfColumnText(pdfDoc, page, String(row.qty || "1"), cols.qty, cellY, {
      size: 8.4,
      color: dark,
      align: "center",
    });

    pdfColumnText(pdfDoc, page, row.rate || "₹ 0", cols.rate, cellY, {
      size: 8.4,
      color: dark,
      align: "right",
    });

    pdfColumnText(pdfDoc, page, row.discount || "0 %", cols.discount, cellY, {
      size: 8.4,
      color: dark,
      align: "right",
    });

    pdfColumnText(pdfDoc, page, row.total || "₹ 0", cols.total, cellY, {
      size: 8.6,
      bold: true,
      color: dark,
      align: "right",
    });
  });

  // ---------------------------------------------------------------
  // SUMMARY — placed after the dynamically sized rows.
  // ---------------------------------------------------------------
  const summaryTop = currentY - 8;
  const summaryH = 100;

  page.drawRectangle({
    x: tableX,
    y: summaryTop - summaryH,
    width: tableW,
    height: summaryH,
    color: PDFLib.rgb(...white),
    borderColor: PDFLib.rgb(...border),
    borderWidth: 0.5,
  });

  pdfText(pdfDoc, page, data.amountInWords || "", 40, summaryTop - 22, {
    size: 9.0,
    color: dark,
    maxWidth: 300,
    lineHeight: 11,
  });

  if (data.note) {
    pdfText(pdfDoc, page, `Note: ${data.note}`, 40, summaryTop - 50, {
      size: 8.5,
      color: muted,
      maxWidth: 300,
      lineHeight: 9.5,
    });
  }

  const summaryX = 405;
  const summaryRows = [
    ["Sub Total:", data.subTotal || "₹ 0"],
    ...(data.subsidy ? [["Subsidy (Reference):", data.subsidy]] : []),
    ["Total:", data.grandTotal || "₹ 0"],
  ];

  summaryRows.forEach(([label, value], index) => {
    const y = summaryTop - 20 - index * 25;
    pdfText(pdfDoc, page, label, summaryX, y, {
      size: 8.4,
      bold: index === summaryRows.length - 1,
      color: dark,
    });
    pdfRightText(pdfDoc, page, value, width - 32, y, {
      size: 8.4,
      bold: index === summaryRows.length - 1,
      color: dark,
    });
  });
}

function amountInWordsINR(amount) {
  // Lightweight Indian-number formatter for the quotation template.
  const n = Math.round(Number(amount) || 0);
  if (n === 0) return "Indian Rupee Zero Only";

  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
  ];
  const teens = [
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  function twoDigits(value) {
    if (value < 10) return ones[value];
    if (value < 20) return teens[value - 10];
    return `${tens[Math.floor(value / 10)]}${value % 10 ? ` ${ones[value % 10]}` : ""}`;
  }

  function threeDigits(value) {
    if (value < 100) return twoDigits(value);
    const remainder = value % 100;
    return `${ones[Math.floor(value / 100)]} Hundred${remainder ? ` ${twoDigits(remainder)}` : ""}`;
  }

  const parts = [];
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;

  if (crore) parts.push(`${threeDigits(crore)} Crore`);
  if (lakh) parts.push(`${threeDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${threeDigits(thousand)} Thousand`);
  if (rest) parts.push(threeDigits(rest));

  return `Indian Rupee ${parts.join(" ")} Only`;
}

async function buildTemplateQuotation(data) {
  const pdfDoc = await createTemplatePdf();

  drawCoverPage(pdfDoc, data);
  drawQuotationPage(pdfDoc, data);

  return pdfDoc;
}

function getOrCreatePdfPreviewModal() {
  let modal = document.getElementById("pdfPreviewModal");
  if (modal) return modal;

  modal = document.createElement("div");
  modal.id = "pdfPreviewModal";
  modal.className = "pdf-preview-modal";
  modal.innerHTML = `
    <div class="pdf-preview-dialog" role="dialog" aria-modal="true" aria-labelledby="pdfPreviewTitle">
      <div class="pdf-preview-header">
        <div>
          <h2 id="pdfPreviewTitle">Quotation PDF Preview</h2>
          <p id="pdfPreviewFileName"></p>
        </div>
        <button type="button" class="pdf-preview-close" id="pdfPreviewClose" aria-label="Close PDF preview">&times;</button>
      </div>
      <div class="pdf-preview-body" id="pdfPreviewBody">
        <iframe id="pdfPreviewFrame" title="Quotation PDF preview"></iframe>
      </div>
      <div class="pdf-preview-actions">
        <button type="button" class="btn btn-outline" id="pdfPreviewCloseButton">Close</button>
        <button type="button" class="btn btn-success" id="pdfPreviewDownload">⬇ Download PDF</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const close = () => {
    const frame = document.getElementById("pdfPreviewFrame");
    if (frame?.dataset.objectUrl) {
      URL.revokeObjectURL(frame.dataset.objectUrl);
      frame.dataset.objectUrl = "";
      frame.src = "about:blank";
    }
    modal.classList.remove("is-open");
    document.removeEventListener("keydown", modal._handleEscape);
  };

  modal._close = close;
  modal._handleEscape = (event) => {
    if (event.key === "Escape") close();
  };

  document.getElementById("pdfPreviewClose").addEventListener("click", close);
  document
    .getElementById("pdfPreviewCloseButton")
    .addEventListener("click", close);

  modal.addEventListener("click", (event) => {
    if (event.target === modal) close();
  });

  document
    .getElementById("pdfPreviewDownload")
    .addEventListener("click", () => {
      const frame = document.getElementById("pdfPreviewFrame");
      if (!frame.dataset.objectUrl) return;

      const link = document.createElement("a");
      link.href = frame.dataset.objectUrl;
      link.download = modal.dataset.fileName || "quotation.pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();
    });

  return modal;
}

function openPdfPreviewModal(fileName) {
  const modal = getOrCreatePdfPreviewModal();
  if (modal._close) modal._close();

  const frame = document.getElementById("pdfPreviewFrame");
  const downloadButton = document.getElementById("pdfPreviewDownload");
  const fileNameNode = document.getElementById("pdfPreviewFileName");

  fileNameNode.textContent = fileName;
  // Open the preview immediately. The optimized base template gives the user
  // an instant PDF view while the final data-filled PDF is generated.
  frame.hidden = false;
  frame.src = QUOTATION_TEMPLATE_URL;
  frame.dataset.objectUrl = "";
  frame.dataset.ready = "false";
  if (downloadButton) downloadButton.disabled = true;
  modal.dataset.fileName = fileName;
  modal.classList.add("is-open");
  document.addEventListener("keydown", modal._handleEscape);
}

// iOS Safari has inconsistent support for displaying multi-page PDFs inside
// an iframe. Open the generated PDF in Safari's native PDF viewer instead.
// The MacIntel + touch-points check also covers iPadOS using desktop-style UA.
function isIOSDevice() {
  return (
    /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function openIOSPdfTab() {
  // Open synchronously from the Generate button click so Safari allows the tab.
  return window.open("about:blank", "_blank");
}

function previewPDF(bytes, fileName, iosPreviewWindow = null) {
  if (!bytes) throw new Error("PDF document was not generated.");

  const blob =
    bytes instanceof Blob
      ? bytes
      : new Blob([bytes], { type: "application/pdf" });

  const url = URL.createObjectURL(blob);

  // Keep the generating page alive as the Blob URL's owner while Safari loads
  // the PDF in its native viewer.
  if (iosPreviewWindow && !iosPreviewWindow.closed) {
    iosPreviewWindow.location.replace(url);
    return;
  }

  if (iosPreviewWindow?.closed) {
    openPdfPreviewModal(fileName);
  }

  // Existing desktop and Android iframe preview remains unchanged.
  const modal = getOrCreatePdfPreviewModal();
  const frame = document.getElementById("pdfPreviewFrame");
  const downloadButton = document.getElementById("pdfPreviewDownload");

  document.getElementById("pdfPreviewFileName").textContent = fileName;
  frame.hidden = false;
  frame.src = url;
  frame.dataset.objectUrl = url;
  frame.dataset.ready = "true";
  if (downloadButton) downloadButton.disabled = false;
  modal.dataset.fileName = fileName;
  modal.classList.add("is-open");
  document.addEventListener("keydown", modal._handleEscape);
}

async function saveQuotationLog(data) {
  const response = await fetch("/api/log-quotation", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      quotation: data,
      website: document.getElementById("quotationWebsite")?.value || "",
    }),
  });

  if (!response.ok) {
    let message = "The quotation could not be saved to the log.";
    try {
      const result = await response.json();
      if (typeof result.error === "string") message = result.error;
    } catch (error) {
      console.error(
        "Unable to read the quotation logging error response:",
        error,
      );
    }
    throw new Error(message);
  }
}

async function generateAndPreviewTemplatePDF(data, fileName) {
  const useIOSNativeViewer = isIOSDevice();
  const iosPreviewWindow = useIOSNativeViewer ? openIOSPdfTab() : null;

  if (!useIOSNativeViewer || !iosPreviewWindow) {
    openPdfPreviewModal(fileName);
  }

  try {
    const pdfDoc = await buildTemplateQuotation(data);
    const bytes = await pdfDoc.save({
      // Avoid compressed object streams for compatibility with older iOS PDFKit.
      useObjectStreams: !useIOSNativeViewer,
      objectsPerTick: Infinity,
    });

    if (pdfDoc.__unsupportedTextCharacters?.size) {
      console.warn(
        "Some quotation characters are not supported by the PDF font and were replaced with '?':",
        [...pdfDoc.__unsupportedTextCharacters],
      );
    }

    previewPDF(bytes, fileName, iosPreviewWindow);
    try {
      await saveQuotationLog(data);
    } catch (error) {
      console.error("Quotation was generated but could not be logged:", error);
      alert(
        `The PDF was generated, but the quotation could not be saved to the log.\n\n${error.message}`,
      );
    }
  } catch (error) {
    console.error("Quotation PDF error:", error);

    if (iosPreviewWindow && !iosPreviewWindow.closed) {
      iosPreviewWindow.close();
    }

    const modal = document.getElementById("pdfPreviewModal");
    if (modal?._close) modal._close();

    alert(`Unable to generate the quotation PDF.\n\n${error.message}`);
  }
}

function preloadQuotationAssets() {
  // Warm the large template while the dealer is entering form data, so Preview does not
  // have to wait for a large template download after the dealer clicks the button.
  loadQuotationTemplate().catch(() => {});
}

document.addEventListener("DOMContentLoaded", () => {
  setTodayDate();
  lockChannelPartnerPrefix();

  // Start warming the PDF assets immediately so Preview does not wait for the
  // template download after the dealer clicks the button.
  preloadQuotationAssets();
});
