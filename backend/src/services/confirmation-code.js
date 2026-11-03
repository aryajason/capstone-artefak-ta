const crypto = require("node:crypto");

// Leaves out look-alikes such as 0/O and 1/I/L.
const CHARACTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

// TA- and 12 random characters in groups of 4, e.g. TA-8F3K-Q7XM-2PHD.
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
