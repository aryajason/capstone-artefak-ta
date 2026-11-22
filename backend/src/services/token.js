const jwt = require("jsonwebtoken");

const ALGORITHM = "HS256";

function signToken(user) {
  const token = jwt.sign({ role: user.role }, process.env.JWT_SECRET, {
    subject: user.id,
    algorithm: ALGORITHM,
    expiresIn: "8h",
  });
  return { token, expiresAt: new Date(jwt.decode(token).exp * 1000).toISOString() };
}

// Melempar error kalau token diubah, kedaluwarsa, atau ditandatangani dengan cara lain.
function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET, { algorithms: [ALGORITHM] });
}

module.exports = { signToken, verifyToken };
