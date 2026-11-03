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

// Loads the user from the database on each request, so a deleted user or a changed role takes
// effect immediately. Sets req.user.
async function requireAuth(req, res, next) {
  const user = await prisma.user.findUnique({ where: { id: readUserId(req) } });
  if (!user) throw unauthenticated();
  req.user = user;
  next();
}

// For public routes. No token: a visitor, and req.user is null. A token that is sent must be valid,
// so the frontend learns that it has expired.
async function optionalAuth(req, res, next) {
  if (!req.headers.authorization) {
    req.user = null;
    next();
    return;
  }
  await requireAuth(req, res, next);
}

// Use after requireAuth.
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new AppError(403, "FORBIDDEN", "You don't have permission to do this.");
    }
    next();
  };
}

// Use after requireAuth.
function requireCompleteProfile(req, res, next) {
  if (!toUser(req.user).profileComplete) {
    throw new AppError(403, "PROFILE_INCOMPLETE", "Please fill in your profile first.");
  }
  next();
}

module.exports = { requireAuth, optionalAuth, requireRole, requireCompleteProfile };
