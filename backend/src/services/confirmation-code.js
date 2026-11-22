const crypto = require("node:crypto");

// Tanpa karakter yang mirip, seperti 0/O dan 1/I/L.
const CHARACTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

// TA- dan 12 karakter acak dalam grup berisi 4, misalnya TA-8F3K-Q7XM-2PHD.
function generateConfirmationCode() {
  const groups = [];
  for (let group = 0; group < 3; group += 1) {
    let characters = "";
    for (let i = 0; i < 4; i += 1) characters += CHARACTERS[crypto.randomInt(CHARACTERS.length)];
    groups.push(characters);
  }
  return `TA-${groups.join("-")}`;
}

module.exports = { generateConfirmationCode };
