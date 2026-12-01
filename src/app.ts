import express from "express";
import cors from "cors";
import { authRoutes } from "./modules/auth/auth.route";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware";
import { eventRoutes } from "./modules/event/event.route";
import { bookingRoutes } from "./modules/booking/booking.route";

const app = express();

app.use(cors());
app.use(express.json());


app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/bookings", bookingRoutes);

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "EventHive API is running",
    data: null,
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
