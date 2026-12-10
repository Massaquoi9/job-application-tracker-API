import { Router } from "express";
import * as auth from "../controllers/auth.js";
import { validate } from "../middleware/validate.js";
import { registerBody, loginBody } from "../schemas/auth.js";

const router = Router();

router.post("/register", validate({ body: registerBody }), auth.register);
router.post("/login", validate({ body: loginBody }), auth.login);

export default router;