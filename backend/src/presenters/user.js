// User seperti yang ditampilkan API: objek User di docs/api.md. passwordHash tidak pernah disertakan.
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
