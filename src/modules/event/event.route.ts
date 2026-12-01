import { Router } from "express";
import { eventController } from "./event.controller";
import { auth } from "../../middleware/auth.middleware";
import { validateBody } from "../../middleware/validate.middleware";
import { createEventSchema } from "./event.validation";

const router = Router();

router.post("/", auth("organizer"), validateBody(createEventSchema), eventController.createEvent);
router.get("/", eventController.getAll);


export const eventRoutes = router;