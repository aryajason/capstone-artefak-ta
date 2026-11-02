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

// Throws if the token is changed, expired or signed any other way.
function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET, { algorithms: [ALGORITHM] });
}

module.exports = { signToken, verifyToken };
