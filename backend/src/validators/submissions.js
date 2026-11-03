const { AppError } = require("../lib/errors");
const { failIfAny } = require("./auth");

const MAX_FILE_BYTES = 104857600; // 100 MB
const ACCESS_POLICIES = ["PUBLIC", "INTERNAL", "PRIVATE"];
const STATUSES = ["DRAFT", "SUBMITTED", "NEED_REVISION", "VERIFIED", "REVOKED"];
// Checked by extension, because browsers report file types inconsistently.
const ALLOWED_EXTENSIONS = {
  DOCUMENT: [".pdf"],
  DATASET: [".csv", ".json", ".xlsx", ".zip"],
  SOURCE_CODE: [".zip", ".tar.gz", ".tgz"],
  OTHER: [".pdf", ".zip", ".png", ".jpg", ".jpeg", ".mp4"],
};

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function validateSubmission(body) {
  const title = text(body?.title);
  const advisor = text(body?.advisor);
  const year = body?.year;
  const keywords = body?.keywords ?? [];
  const accessPolicy = body?.accessPolicy ?? "INTERNAL";

  const details = {};
  if (!title) details.title = "Title is required.";
  if (!advisor) details.advisor = "Advisor is required.";
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    details.year = "Year must be between 2000 and 2100.";
  }
  if (!Array.isArray(keywords) || keywords.some((keyword) => typeof keyword !== "string")) {
    details.keywords = "Keywords must be a list of words.";
  }
  if (!ACCESS_POLICIES.includes(accessPolicy)) {
    details.accessPolicy = "Access policy must be PUBLIC, INTERNAL or PRIVATE.";
  }
  failIfAny(details);

  return { title, advisor, year, keywords, accessPolicy, abstract: text(body?.abstract) || null };
}

function validateFile(body) {
  const kind = body?.kind;
  const fileName = text(body?.fileName);
  const sizeBytes = body?.sizeBytes;

  const details = {};
  if (!Object.hasOwn(ALLOWED_EXTENSIONS, kind ?? "")) {
    details.kind = "Kind must be DOCUMENT, DATASET, SOURCE_CODE or OTHER.";
  }
  if (!fileName) details.fileName = "File name is required.";
  if (!Number.isInteger(sizeBytes) || sizeBytes <= 0) details.sizeBytes = "Size must be a positive whole number.";
  failIfAny(details);

  const lowerName = fileName.toLowerCase();
  if (!ALLOWED_EXTENSIONS[kind].some((extension) => lowerName.endsWith(extension))) {
    throw new AppError(400, "UNSUPPORTED_FILE_TYPE", `A ${kind} file must be: ${ALLOWED_EXTENSIONS[kind].join(", ")}.`);
  }
  if (sizeBytes > MAX_FILE_BYTES) throw fileTooLarge();

  // Browsers leave the type empty for files they don't recognise.
  return { kind, fileName, sizeBytes, mimeType: text(body?.mimeType) || "application/octet-stream" };
}

// The filters of GET /submissions/me. Both are optional.
function validateListFilters(query) {
  const status = query.status || null;
  if (status && !STATUSES.includes(status)) {
    failIfAny({ status: `Status must be one of ${STATUSES.join(", ")}.` });
  }
  return { status, q: text(query.q) };
}

function fileTooLarge() {
  return new AppError(413, "FILE_TOO_LARGE", "A file can be at most 100 MB.");
}

module.exports = { MAX_FILE_BYTES, validateSubmission, validateFile, validateListFilters, fileTooLarge };
