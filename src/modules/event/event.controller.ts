import type { Request, Response } from "express";
import { eventService } from "./event.service";
import { sendResponse } from "../../utils/sendResponse";

const createEvent = async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
    }
    const result = await eventService.createEventIntoDB(req.body, userId);
    sendResponse(res, 201, "Event created successfully", result);
};

const getAll = async (req: Request, res: Response) => {
    const raw = req.query.search;
    const search = typeof raw === "string" && raw.trim() !== "" ? raw.trim() : undefined;
    const result = await eventService.getAllEventsFromDB(search);
    sendResponse(res, 200, "Events retrieved successfully", result);
}


export const eventController = {
    createEvent,
    getAll
}