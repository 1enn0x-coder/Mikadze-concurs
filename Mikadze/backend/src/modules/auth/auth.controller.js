const asyncHandler = require("../../shared/asyncHandler");
const authService = require("./auth.service");

const loginAdmin = asyncHandler(async (req, res) => {
  const result = await authService.loginAdmin(req.body);

  return res.status(200).json({
    success: true,
    ...result,
  });
});

module.exports = {
  loginAdmin,
};
