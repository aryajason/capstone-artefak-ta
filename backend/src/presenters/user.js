// The user as the API shows it: the User object in docs/api.md. Never includes passwordHash.
function toUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    studentNumber: user.studentNumber,
    programme: user.programme,
    profileComplete:
      user.role !== "STUDENT" || Boolean(user.name && user.studentNumber && user.programme),
  };
}

module.exports = { toUser };
