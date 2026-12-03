const { failIfAny } = require("./auth");
const { readPage } = require("./submissions");

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

// Mengabaikan huruf besar/kecil, spasi, dan tanda hubung: "ta 8f3k-q7xm2phd" menjadi "TA-8F3K-Q7XM-2PHD".
// Apa pun yang tidak mungkin sebuah kode menjadi null, yang dijawab route dengan CODE_NOT_FOUND.
function normalizeCode(value) {
  const characters = text(value).toUpperCase().replace(/[^A-Z0-9]/g, "");
  const groups = characters.match(/^TA([A-Z0-9]{4})([A-Z0-9]{4})([A-Z0-9]{4})$/);
  return groups ? `TA-${groups.slice(1).join("-")}` : null;
}

function validateCodeCheck(body) {
  if (!text(body?.code)) failIfAny({ code: "Code is required." });
  return normalizeCode(body.code);
}

function validateRevokeReason(body) {
  const reason = text(body?.reason);
  if (reason.length < 10 || reason.length > 500) {
    failIfAny({ reason: "The reason must be 10 to 500 characters." });
  }
  return reason;
}

function validateHistoryQuery(query) {
  const details = {};
  const { page, pageSize } = readPage(query, details);
  failIfAny(details);
  return { page, pageSize };
}

module.exports = { normalizeCode, validateCodeCheck, validateRevokeReason, validateHistoryQuery };
