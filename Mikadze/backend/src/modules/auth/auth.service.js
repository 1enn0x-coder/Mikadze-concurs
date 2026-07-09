const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const env = require("../../config/env");
const ApiError = require("../../shared/ApiError");
const authRepository = require("./auth.repository");

async function loginAdmin({ email, password }) {
  const admin = await authRepository.findAdminByEmail(email);

  if (!admin || Number(admin.is_active) !== 1) {
    throw new ApiError(401, "Invalid email or password");
  }

  const passwordMatches = await bcrypt.compare(password, admin.password_hash);

  if (!passwordMatches) {
    throw new ApiError(401, "Invalid email or password");
  }

  await authRepository.updateLastLoginAt(admin.id);

  const token = jwt.sign(
    {
      adminId: admin.id,
      email: admin.email,
    },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES_IN,
    },
  );

  return {
    message: "Login successful",
    token,
    admin: {
      id: admin.id,
      email: admin.email,
      name: admin.name,
    },
  };
}

module.exports = {
  loginAdmin,
};
