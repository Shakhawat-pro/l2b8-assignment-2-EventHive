import { Router } from "express";
import { authController } from "./auth.controller";
import { validateBody } from "../../middleware/validate.middleware";
import { loginSchema, signupSchema } from "./auth.validation";

const router = Router();

router.post("/signup", validateBody(signupSchema), authController.signup);

router.post("/login", validateBody(loginSchema), authController.login);

export const authRoutes = router;
