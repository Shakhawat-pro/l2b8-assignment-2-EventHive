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

const getAllEvent = async (req: Request, res: Response) => {
    const raw = req.query.search;
    const search = typeof raw === "string" && raw.trim() !== "" ? raw.trim() : undefined;
    const result = await eventService.getAllEventsFromDB(search);
    sendResponse(res, 200, "Events retrieved successfully", result);
}

export const getById = async (req: Request, res: Response) => {
    const eventId = req.params.id as string;
    const result = await eventService.getEventByIdFromDB(eventId);
    if (!result) {
        return res.status(404).json({ message: "Event not found" });
    }
    sendResponse(res, 200, "Event retrieved successfully", result);
}

const updateEvent = async (req: Request, res: Response) => {
    const eventId = req.params.id as string;
    const user = req.user;
    if (!user) {
        return res.status(401).json({ message: "Unauthorized" });
    }
    const result = await eventService.updateEventInDB(eventId, req.body, user);
    sendResponse(res, 200, "Event updated successfully", result);
};

const deleteEvent = async (req: Request, res: Response) => {
    const eventId = req.params.id as string;
    const user = req.user;
    if (!user) {
        return res.status(401).json({ message: "Unauthorized" });
    }
    await eventService.deleteEventFromDB(eventId, user);
    sendResponse(res, 200, "Event deleted successfully", null);
};

export const eventController = {
    createEvent,
    getAllEvent,
    getById,
    updateEvent,
    deleteEvent
}