import type { Request, Response } from "express";
import { eventService } from "./event.service";
import { sendResponse } from "../../utils/sendResponse";
import { AppError } from "../../utils/AppError";

const parseEventId = (rawId: string | string[] | undefined): string => {
    if (typeof rawId !== "string" || !/^\d+$/.test(rawId)) {
        throw new AppError(400, "Invalid event id");
    }

    const eventId = Number(rawId);
    if (!Number.isSafeInteger(eventId) || eventId < 1 || eventId > 2147483647) {
        throw new AppError(400, "Invalid event id");
    }

    return rawId;
};

const createEvent = async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
        throw new AppError(401, "Unauthorized");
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
    const eventId = parseEventId(req.params.id);
    const result = await eventService.getEventByIdFromDB(eventId);
    if (!result) {
        throw new AppError(404, "Event not found");
    }
    sendResponse(res, 200, "Event retrieved successfully", result);
}

const updateEvent = async (req: Request, res: Response) => {
    const eventId = parseEventId(req.params.id);
    const user = req.user;
    if (!user) {
        throw new AppError(401, "Unauthorized");
    }
    const result = await eventService.updateEventInDB(eventId, req.body, user);
    sendResponse(res, 200, "Event updated successfully", result);
};

const deleteEvent = async (req: Request, res: Response) => {
    const eventId = parseEventId(req.params.id);
    const user = req.user;
    if (!user) {
        throw new AppError(401, "Unauthorized");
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