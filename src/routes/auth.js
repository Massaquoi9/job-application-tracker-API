import { Router } from "express";
import * as auth from "../controllers/auth.js";
import { validate } from "../middleware/validate.js";
import { registerBody, loginBody, forgotPasswordBody, resetPasswordBody } from "../schemas/auth.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.post("/register", validate({ body: registerBody }), auth.register);
router.post("/login", validate({ body: loginBody }), auth.login);
router.post("/forgot-password", validate({ body: forgotPasswordBody }), auth.forgotPassword);
router.post("/reset-password", validate({ body: resetPasswordBody }), auth.resetPassword);

router.post("/refresh", auth.refresh);
router.post("/logout", auth.logout);
router.post("/logout-all", requireAuth, auth.logoutAll);

export default router;