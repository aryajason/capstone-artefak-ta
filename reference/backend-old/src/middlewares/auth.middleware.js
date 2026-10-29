const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    // For testing locally without a real login system, we will fake an Admin user.
    // In production, this data comes from a real login token.
    req.user = { id: "test-user-id", role: "ADMIN", email: "admin@test.com" }; 
    
    const userRole = req.user.role;
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({ error: "Access denied based on current access policy." });
    }
    next();
  };
};

module.exports = { authorizeRoles };