const { AppError } = require("../lib/errors");
const { failIfAny } = require("./auth");

const MAX_PDF_BYTES = 31457280; // 30 MB
const MAX_FILE_BYTES = 104857600; // 100 MB
const ACCESS_POLICIES = ["PUBLIC", "INTERNAL", "PRIVATE"];
const STATUSES = ["DRAFT", "SUBMITTED", "NEED_REVISION", "VERIFIED", "REVOKED"];
const QUEUE_STATUSES = STATUSES.filter((status) => status !== "DRAFT");
const ARTIFACT_SORTS = ["newest", "title"];
const QUEUE_SORTS = ["newest", "oldest"];
const AUDIT_ACTIONS = ["STATUS_CHANGE", "METADATA_EDIT", "FILE_REPLACED", "CODE_REVOKED", "CODE_CHECKED"];
// Dicek berdasarkan ekstensi, karena browser melaporkan tipe file secara tidak konsisten.
const ALLOWED_EXTENSIONS = {
  DOCUMENT: [".pdf"],
  DATASET: [".csv", ".json", ".xlsx", ".zip"],
  SOURCE_CODE: [".zip", ".tar.gz", ".tgz"],
  OTHER: [".pdf", ".zip", ".png", ".jpg", ".jpeg", ".mp4"],
};

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

// Field metadata. Dengan partial, field yang tidak dikirim dilewati, bukan diwajibkan.
function checkMetadata(body, { partial }) {
  const sent = (field) => !partial || body?.[field] !== undefined;
  const fields = {};
  const details = {};

  if (sent("title")) {
    fields.title = text(body?.title);
    if (!fields.title) details.title = "Title is required.";
  }
  if (sent("advisor")) {
    fields.advisor = text(body?.advisor);
    if (!fields.advisor) details.advisor = "Advisor is required.";
  }
  if (sent("year")) {
    fields.year = body?.year;
    if (!Number.isInteger(fields.year) || fields.year < 2000 || fields.year > 2100) {
      details.year = "Year must be between 2000 and 2100.";
    }
  }
  if (sent("keywords")) {
    fields.keywords = body?.keywords ?? [];
    if (!Array.isArray(fields.keywords) || fields.keywords.some((keyword) => typeof keyword !== "string")) {
      details.keywords = "Keywords must be a list of words.";
    }
  }
  if (sent("accessPolicy")) {
    fields.accessPolicy = body?.accessPolicy ?? "INTERNAL";
    if (!ACCESS_POLICIES.includes(fields.accessPolicy)) {
      details.accessPolicy = "Access policy must be PUBLIC, INTERNAL or PRIVATE.";
    }
  }
  if (sent("abstract")) fields.abstract = text(body?.abstract) || null;
  failIfAny(details);

  return fields;
}

function validateSubmission(body) {
  return checkMetadata(body, { partial: false });
}

function validateSubmissionChanges(body) {
  const changes = checkMetadata(body, { partial: true });
  if (Object.keys(changes).length === 0) {
    failIfAny({ body: "Send at least one field to change." });
  }
  return changes;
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
  if (sizeBytes > maxBytes(kind)) throw fileTooLarge(kind);

  // Browser mengosongkan tipe untuk file yang tidak dikenalinya.
  return { kind, fileName, sizeBytes, mimeType: text(body?.mimeType) || "application/octet-stream" };
}

function validateListFilters(query) {
  const status = query.status || null;
  if (status && !STATUSES.includes(status)) {
    failIfAny({ status: `Status must be one of ${STATUSES.join(", ")}.` });
  }
  return { status, q: text(query.q) };
}

function readPage(query, details) {
  const page = query.page === undefined ? 1 : Number(query.page);
  const pageSize = query.pageSize === undefined ? 20 : Number(query.pageSize);
  if (!Number.isInteger(page) || page < 1) details.page = "Page must be a whole number from 1.";
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    details.pageSize = "Page size must be a whole number from 1 to 100.";
  }
  return { page, pageSize };
}

// Draft tidak pernah masuk antrean.
function validateQueueFilters(query) {
  const status = query.status || null;
  const sort = query.sort || "newest";
  const details = {};
  if (status && !QUEUE_STATUSES.includes(status)) {
    details.status = `Status must be one of ${QUEUE_STATUSES.join(", ")}.`;
  }
  if (!QUEUE_SORTS.includes(sort)) details.sort = `Sort must be ${QUEUE_SORTS.join(" or ")}.`;
  const { page, pageSize } = readPage(query, details);
  failIfAny(details);

  return { status, q: text(query.q), sort, page, pageSize };
}

// submissionId yang tidak dikenal tidak error, hanya tidak menemukan apa-apa.
function validateAuditLogFilters(query) {
  const action = query.action || null;
  const details = {};
  if (action && !AUDIT_ACTIONS.includes(action)) {
    details.action = `Action must be one of ${AUDIT_ACTIONS.join(", ")}.`;
  }
  const { page, pageSize } = readPage(query, details);
  failIfAny(details);

  return { submissionId: text(query.submissionId) || null, action, page, pageSize };
}

function validateArtifactFilters(query) {
  const year = query.year ? Number(query.year) : null;
  const sort = query.sort || "newest";
  const details = {};
  if (year !== null && !Number.isInteger(year)) details.year = "Year must be a whole number.";
  if (!ARTIFACT_SORTS.includes(sort)) details.sort = `Sort must be ${ARTIFACT_SORTS.join(" or ")}.`;
  const { page, pageSize } = readPage(query, details);
  failIfAny(details);

  return { q: text(query.q), year, sort, page, pageSize };
}

// Apa yang diubah mahasiswa, wajib saat resubmit setelah diminta revisi.
function validateChangeNote(body) {
  const changeNote = text(body?.changeNote);
  if (changeNote.length < 1 || changeNote.length > 1000) {
    failIfAny({ changeNote: "Say what you changed, in 1 to 1000 characters." });
  }
  return changeNote;
}

function validateRevisionNote(body) {
  const revisionNote = text(body?.revisionNote);
  if (revisionNote.length < 10 || revisionNote.length > 2000) {
    failIfAny({ revisionNote: "The note must be 10 to 2000 characters." });
  }
  return revisionNote;
}

function maxBytes(kind) {
  return kind === "DOCUMENT" ? MAX_PDF_BYTES : MAX_FILE_BYTES;
}

function fileTooLarge(kind) {
  const message =
    kind === "DOCUMENT" ? "The thesis PDF can be at most 30 MB." : `A ${kind} file can be at most 100 MB.`;
  return new AppError(413, "FILE_TOO_LARGE", message);
}

function invalidPdf() {
  return new AppError(
    400,
    "INVALID_PDF",
    "The thesis PDF can't be opened. It may be damaged or password-protected. Upload it again.",
  );
}

module.exports = {
  STATUSES,
  readPage,
  validateSubmission,
  validateSubmissionChanges,
  validateFile,
  validateListFilters,
  validateQueueFilters,
  validateArtifactFilters,
  validateAuditLogFilters,
  validateRevisionNote,
  validateChangeNote,
  maxBytes,
  fileTooLarge,
  invalidPdf,
};
