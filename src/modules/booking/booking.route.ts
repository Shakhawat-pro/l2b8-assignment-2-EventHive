import { Router } from "express";
import { validateBody } from "../../middleware/validate.middleware";
import { bookingController } from "./booking.controller";
import { auth } from "../../middleware/auth.middleware";
import { createBookingSchema } from "./booking.validation";

const router = Router();

router.post("/", auth("attendee", "organizer"), validateBody(createBookingSchema), bookingController.createBooking);
router.get("/", auth(), bookingController.getMyBookings);
router.patch("/:id/cancel", auth(), bookingController.cancelBooking);


export const bookingRoutes = router;
