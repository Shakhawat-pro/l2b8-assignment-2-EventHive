import express from "express";
import cors from "cors";
import { authRoutes } from "./modules/auth/auth.route";

const app = express();

app.use(cors());
app.use(express.json());


app.use("/api/v1/auth", authRoutes);

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "EventHive API is running",
    data: null,
  });
});

export default app;
