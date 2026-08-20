export const EVENT_STATUSES = [
    "Enquiry",
    "Quoted",
    "Confirmed",
    "In Progress",
    "Completed",
    "Cancelled",
] as const;

export type EventStatus = (typeof EVENT_STATUSES)[number];

export const EVENT_STATUS_TRANSITIONS: Record<EventStatus, EventStatus[]> = {
    Enquiry: ["Quoted", "Cancelled"],
    Quoted: ["Confirmed", "Cancelled"],
    Confirmed: ["In Progress", "Cancelled"],
    "In Progress": ["Completed"],
    Completed: [],
    Cancelled: [],
};

export function isEventStatus(value: unknown): value is EventStatus {
    return EVENT_STATUSES.includes(value as EventStatus);
}

export function canTransitionEventStatus(
    from: EventStatus,
    to: EventStatus,
) {
    return EVENT_STATUS_TRANSITIONS[from].includes(to);
}
