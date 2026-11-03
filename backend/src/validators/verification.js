const { failIfAny } = require("./auth");
const { readPage } = require("./submissions");

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

// Ignores case, spaces and dashes: "ta 8f3k-q7xm2phd" becomes "TA-8F3K-Q7XM-2PHD".
// Anything that can't be a code becomes null, which the route answers with CODE_NOT_FOUND.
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

// GET /verification/history takes only page and pageSize.
function validateHistoryQuery(query) {
  const details = {};
  const { page, pageSize } = readPage(query, details);
  failIfAny(details);
  return { page, pageSize };
}

module.exports = { normalizeCode, validateCodeCheck, validateRevokeReason, validateHistoryQuery };
