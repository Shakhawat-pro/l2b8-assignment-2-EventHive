import { Router } from "express";
import { eventController } from "./event.controller";
import { auth } from "../../middleware/auth.middleware";
import { validateBody } from "../../middleware/validate.middleware";
import { createEventSchema, updateEventSchema } from "./event.validation";

const router = Router();

router.post("/", auth("organizer"), validateBody(createEventSchema), eventController.createEvent);
router.get("/", eventController.getAllEvent);
router.get("/:id", eventController.getById);
router.patch("/:id", auth(), validateBody(updateEventSchema), eventController.updateEvent);
router.delete("/:id", auth(), eventController.deleteEvent);

export const eventRoutes = router;