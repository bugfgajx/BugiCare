import { useEffect, useRef, useState } from "react";
import { api } from "./api";
import { useAction } from "./hooks";
import { useAuth } from "./auth";
import {
  clinicInstant,
  clinicNow,
  DAY_MS,
  validateBooking,
} from "./clinic-time";
import type { Appointment } from "./types";

export function AppointmentActions({
  row,
  refresh,
}: {
  row: Appointment;
  refresh: () => void;
}) {
  const { user } = useAuth(),
    a = useAction(),
    dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState(""),
    [reason, setReason] = useState(""),
    [emergency, setEmergency] = useState(false),
    [date, setDate] = useState(row.appointmentDate),
    [time, setTime] = useState(row.appointmentTime.slice(0, 5)),
    [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (mode) dialog.current?.showModal();
  }, [mode]);
  const patient = user!.role === "Patient",
    future = clinicInstant(row.appointmentDate, row.appointmentTime) > now,
    late =
      clinicInstant(row.appointmentDate, row.appointmentTime) - now < DAY_MS,
    pending = row.status === "CancelRequested";
  function open(value: string) {
    setReason("");
    setEmergency(false);
    a.clear();
    setMode(value);
  }
  const title =
    mode === "reschedule"
      ? "Reschedule appointment"
      : mode === "review"
        ? "Review cancellation request"
        : late && patient
          ? "Request cancellation"
          : "Cancel appointment";
  async function submit(decision?: string) {
    const ok = await a.run(
      async () => {
        const body =
          mode === "reschedule"
            ? {
                action: "reschedule",
                appointmentDate: date,
                appointmentTime: time + ":00",
                cancellationReason: reason.trim(),
              }
            : mode === "review"
              ? { action: decision, cancellationReason: reason.trim() }
              : {
                  status: "Cancelled",
                  cancellationReason: reason.trim(),
                  ...(patient ? { emergency } : {}),
                };
        if (mode === "reschedule") validateBooking(date, time);
        if (!reason.trim()) throw new Error("Please enter a reason.");
        await api(`/appointments/${row.appointmentId}`, {
          method: "PATCH",
          body,
        });
      },
      mode === "reschedule"
        ? "Appointment rescheduled."
        : mode === "review"
          ? "Cancellation decision saved."
          : "Cancellation action saved.",
    );
    if (ok) {
      setMode("");
      refresh();
    }
  }
  return (
    <>
      {a.message && <span role="status">{a.message}</span>}
      {row.status === "Scheduled" && future && (
        <>
          <button className="secondary" onClick={() => open("cancel")}>
            {patient && late ? "Request cancellation" : "Cancel"}
          </button>
          {["Patient", "Receptionist"].includes(user!.role) &&
            (!patient || !late) && (
              <button className="secondary" onClick={() => open("reschedule")}>
                Reschedule
              </button>
            )}
        </>
      )}
      {pending && (
        <span>
          Cancellation requested
          {row.cancellationRequest?.emergency ? " · Emergency" : ""}. Slot
          reserved.
        </span>
      )}
      {pending && !patient && (
        <button className="secondary" onClick={() => open("review")}>
          Review request
        </button>
      )}
      {row.cancellationRequest && (
        <details>
          <summary>Cancellation details</summary>
          <p>{row.cancellationRequest.reason}</p>
          <p>
            {row.cancellationRequest.emergency
              ? "Emergency request; no automatic penalties."
              : "No automatic fees or penalties."}
          </p>
          <p>
            Requested by user #{row.cancellationRequest.requestedBy} ·{" "}
            {new Date(row.cancellationRequest.requestedAt).toLocaleString(
              "en-PH",
              { timeZone: "Asia/Manila" },
            )}{" "}
            PHT
          </p>
          {row.cancellationDecision && (
            <p>
              {row.cancellationDecision.decision}:{" "}
              {row.cancellationDecision.reason} · By user #
              {row.cancellationDecision.performedBy} ·{" "}
              {new Date(row.cancellationDecision.performedAt).toLocaleString(
                "en-PH",
                { timeZone: "Asia/Manila" },
              )}{" "}
              PHT
            </p>
          )}
        </details>
      )}
      {!row.cancellationRequest && row.cancellationDecision && (
        <details>
          <summary>Cancellation reason</summary>
          <p>{row.cancellationDecision.reason}</p>
          <p>
            By user #{row.cancellationDecision.performedBy} ·{" "}
            {new Date(row.cancellationDecision.performedAt).toLocaleString(
              "en-PH",
              { timeZone: "Asia/Manila" },
            )}{" "}
            PHT
          </p>
        </details>
      )}
      {mode && (
        <dialog
          ref={dialog}
          aria-label={title}
          onCancel={(e) => {
            e.preventDefault();
            if (!a.busy) setMode("");
          }}
        >
          <header>
            <h2>{title}</h2>
            <button
              className="secondary"
              disabled={a.busy}
              onClick={() => setMode("")}
            >
              Close
            </button>
          </header>
          <p>
            Appointment #{row.appointmentId} · {row.appointmentDate} at{" "}
            {row.appointmentTime.slice(0, 5)} (Asia/Manila)
          </p>
          {a.error && (
            <p role="alert" className="notice error">
              {a.error}
            </p>
          )}
          {mode === "review" && (
            <>
              <p>Patient reason: {row.cancellationRequest?.reason}</p>
              <p>
                {row.cancellationRequest?.emergency
                  ? "Emergency request. "
                  : ""}
                The slot stays reserved until approval. No automatic penalties
                apply.
              </p>
              {!future && (
                <p>
                  This appointment is past. Approval is unavailable; reject the
                  request to restore Scheduled for staff follow-up.
                </p>
              )}
            </>
          )}
          {mode === "cancel" && patient && (
            <p>
              {late
                ? "Less than 24 hours remain. This submits a request for clinic review; your appointment stays reserved."
                : "At least 24 hours remain. You can cancel immediately."}{" "}
              No automatic fees or penalties apply.
            </p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(mode === "review" ? "approveCancellation" : undefined);
            }}
          >
            <fieldset disabled={a.busy}>
              {mode === "reschedule" && (
                <>
                  <label>
                    New appointment date
                    <input
                      type="date"
                      required
                      min={clinicNow().date}
                      value={date}
                      onInput={(e) => setDate(e.currentTarget.value)}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </label>
                  <label>
                    New appointment time (Asia/Manila)
                    <input
                      type="time"
                      required
                      value={time}
                      min={
                        date === clinicNow().date ? clinicNow().time : undefined
                      }
                      onInput={(e) => setTime(e.currentTarget.value)}
                      onChange={(e) => setTime(e.target.value)}
                    />
                  </label>
                </>
              )}
              <label>
                Reason
                <textarea
                  required
                  maxLength={255}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
              {mode === "cancel" && patient && late && (
                <label>
                  <input
                    type="checkbox"
                    checked={emergency}
                    onChange={(e) => setEmergency(e.target.checked)}
                  />{" "}
                  Emergency cancellation request
                </label>
              )}
              <div className="actions">
                <button type="submit" disabled={mode === "review" && !future}>
                  {a.busy
                    ? "Saving…"
                    : mode === "review"
                      ? "Approve cancellation"
                      : mode === "reschedule"
                        ? "Save new schedule"
                        : patient && late
                          ? "Submit request"
                          : "Confirm cancellation"}
                </button>
                {mode === "review" && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => submit("rejectCancellation")}
                  >
                    Reject request
                  </button>
                )}
              </div>
            </fieldset>
          </form>
        </dialog>
      )}
    </>
  );
}
