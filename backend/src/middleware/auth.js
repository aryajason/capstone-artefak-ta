const prisma = require("../lib/prisma");
const { AppError } = require("../lib/errors");
const { verifyToken } = require("../services/token");
const { toUser } = require("../presenters/user");

function unauthenticated() {
  return new AppError(401, "UNAUTHENTICATED", "Please log in.");
}

function readUserId(req) {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");
  if (scheme !== "Bearer" || !token) throw unauthenticated();
  try {
    return verifyToken(token).sub;
  } catch {
    throw unauthenticated();
  }
}

// Pengguna diambil dari database di setiap request, supaya pengguna yang dihapus atau role yang diganti
// langsung berlaku. Hasilnya disimpan di req.user.
async function requireAuth(req, res, next) {
  const user = await prisma.user.findUnique({ where: { id: readUserId(req) } });
  if (!user) throw unauthenticated();
  req.user = user;
  next();
}

// Pakai setelah requireAuth.
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new AppError(403, "FORBIDDEN", "You don't have permission to do this.");
    }
    next();
  };
}

// Pakai setelah requireAuth.
function requireCompleteProfile(req, res, next) {
  if (!toUser(req.user).profileComplete) {
    throw new AppError(403, "PROFILE_INCOMPLETE", "Please fill in your profile first.");
  }
  next();
}

module.exports = { requireAuth, requireRole, requireCompleteProfile };
