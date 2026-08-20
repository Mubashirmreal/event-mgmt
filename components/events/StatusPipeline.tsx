"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, Circle, XCircle } from "lucide-react";
import {
    EVENT_STATUSES,
    EVENT_STATUS_TRANSITIONS,
    type EventStatus,
} from "@/lib/events";
import { cn } from "@/lib/utils";

interface StatusPipelineProps {
    eventId: number;
    currentStatus: string;
}

export function StatusPipeline({
    eventId,
    currentStatus,
}: StatusPipelineProps) {
    const router = useRouter();
    const currentIndex = EVENT_STATUSES.indexOf(currentStatus as EventStatus);
    const isCancelled = currentStatus === "Cancelled";

    const [transitioning, setTransitioning] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const allowedNext = EVENT_STATUS_TRANSITIONS[currentStatus as EventStatus];
    const canTransition = allowedNext && allowedNext.length > 0;

    async function handleTransition(nextStatus: EventStatus) {
        setTransitioning(nextStatus);
        setError(null);

        try {
            const res = await fetch(`/api/events/${eventId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: nextStatus }),
            });

            if (!res.ok) {
                const data = await res.json();
                setError(data.error ?? "Failed to update status.");
                return;
            }

            router.refresh();
        } catch {
            setError("Network error. Please try again.");
        } finally {
            setTransitioning(null);
        }
    }

    return (
        <div className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                    <h2 className="text-sm font-semibold text-gray-900">
                        Status Pipeline
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Current event status: {currentStatus}
                    </p>
                </div>
            </div>

            {/* Status cards */}
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
                {EVENT_STATUSES.map((status, index) => {
                    const isCurrent = status === currentStatus;
                    const isDone =
                        !isCancelled &&
                        currentIndex >= 0 &&
                        index < currentIndex;
                    const isBlocked =
                        isCancelled && status !== "Cancelled"
                            ? true
                            : !isDone && !isCurrent;

                    return (
                        <div
                            key={status}
                            className={cn(
                                "flex items-center gap-3 rounded-lg border px-4 py-3",
                                isCurrent &&
                                    "border-gray-900 bg-gray-900 text-white",
                                isDone &&
                                    "border-green-200 bg-green-50 text-green-800",
                                isBlocked &&
                                    "border-gray-200 bg-gray-50 text-gray-500",
                            )}
                        >
                            {status === "Cancelled" && isCurrent ? (
                                <XCircle size={18} />
                            ) : isDone ||
                              (status === "Completed" && isCurrent) ? (
                                <CheckCircle2 size={18} />
                            ) : (
                                <Circle size={18} />
                            )}
                            <div>
                                <p className="text-sm font-medium">{status}</p>
                                <p
                                    className={cn(
                                        "text-xs",
                                        isCurrent
                                            ? "text-gray-200"
                                            : isDone
                                              ? "text-green-700"
                                              : "text-gray-400",
                                    )}
                                >
                                    {isCurrent
                                        ? "Current"
                                        : isDone
                                          ? "Completed"
                                          : isBlocked &&
                                              status === "Cancelled"
                                            ? "Off pipeline"
                                            : "Pending"}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Transition buttons */}
            {canTransition && (
                <div className="mt-5 border-t border-gray-100 pt-5">
                    <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">
                        Advance status
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {allowedNext.map((nextStatus) => (
                            <button
                                key={nextStatus}
                                onClick={() => handleTransition(nextStatus)}
                                disabled={transitioning !== null}
                                className={cn(
                                    "rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                                    nextStatus === "Cancelled"
                                        ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                                        : "bg-gray-900 text-white hover:bg-gray-700",
                                )}
                            >
                                {transitioning === nextStatus
                                    ? "Updating…"
                                    : `Mark as ${nextStatus}`}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* No further transitions */}
            {!canTransition &&
                currentStatus !== "Enquiry" &&
                currentStatus !== "Cancelled" && (
                    <div className="mt-5 border-t border-gray-100 pt-5">
                        <p className="text-sm text-gray-400">
                            This event has reached a terminal status — no further
                            transitions available.
                        </p>
                    </div>
                )}

            {/* Error */}
            {error && (
                <div className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                    {error}
                </div>
            )}
        </div>
    );
}
