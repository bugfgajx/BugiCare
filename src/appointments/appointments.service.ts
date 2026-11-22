import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { DataSource, EntityManager } from "typeorm";
import { Appointment } from "./appointment.entity";
import { Patient } from "../patients/patient.entity";
import { Doctor } from "../doctors/doctor.entity";
import { MedicalRecord } from "../medical-records/medical-record.entity";
import { Notification } from "../notifications/notification.entity";
import { AppointmentDto, UpdateAppointmentDto } from "./appointment.dto";
import { AppointmentQueryDto } from "../common/pagination.dto";
import { Actor, Role } from "../common/decorators/access";
import { ownDoctor, ownPatient } from "../common/policy";
import { requireFuture, requiresCancellationReview } from "./clinic-time";
import { AppointmentAction } from "./appointment-action.entity";
@Injectable()
export class AppointmentsService {
  constructor(private db: DataSource) {}
  async list(q: AppointmentQueryDto, u: Actor) {
    const where: any = {};
    if (q.status) where.status = q.status;
    if (u.role === Role.Patient) where.patientId = u.patientId;
    if (u.role === Role.Dentist) where.doctorId = u.doctorId;
    const [data, total] = await this.db
      .getRepository(Appointment)
      .findAndCount({
        where,
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        order: {
          appointmentDate: "ASC",
          appointmentTime: "ASC",
          appointmentId: "ASC",
        },
      });
    return { data, total, page: q.page, limit: q.limit };
  }
  async get(id: number, u: Actor, manager = this.db.manager, lock = false) {
    const row = await manager.findOne(Appointment, {
      where: { appointmentId: id },
      ...(lock ? { lock: { mode: "pessimistic_write" as const } } : {}),
    });
    if (!row) throw new NotFoundException("Appointment not found.");
    ownPatient(u, row.patientId);
    ownDoctor(u, row.doctorId);
    return row;
  }
  private notify(manager: EntityManager, row: Appointment, message: string) {
    return manager.save(
      Notification,
      manager.create(Notification, {
        patientId: row.patientId,
        appointmentId: row.appointmentId,
        message,
        notificationType: "InApp",
        sentDate: new Date(),
        status: "Sent",
        isRead: false,
      }),
    );
  }
  async create(dto: AppointmentDto, u: Actor) {
    ownPatient(u, dto.patientId);
    requireFuture(dto.appointmentDate, dto.appointmentTime);
    return this.db.transaction(async (m) => {
      if (!(await m.existsBy(Patient, { patientId: dto.patientId })))
        throw new NotFoundException("Patient not found.");
      if (!(await m.existsBy(Doctor, { doctorId: dto.doctorId })))
        throw new NotFoundException("Doctor not found.");
      requireFuture(dto.appointmentDate, dto.appointmentTime);
      const row = await m.save(
        Appointment,
        m.create(Appointment, { ...dto, status: "Scheduled" }),
      );
      await this.notify(
        m,
        row,
        `Appointment scheduled for ${row.appointmentDate} at ${row.appointmentTime}.`,
      );
      return row;
    });
  }
  async update(id: number, dto: UpdateAppointmentDto, u: Actor) {
    return this.db.transaction(async (m) => {
      const row = await this.get(id, u, m, true);
      const before = {
        status: row.status,
        date: row.appointmentDate,
        time: row.appointmentTime,
      };
      const patient = u.role === Role.Patient;
      const reason = dto.cancellationReason?.trim();
      if (dto.action && dto.status)
        throw new BadRequestException(
          "Send either action or status, not both.",
        );
      if (!dto.action && !dto.status)
        throw new BadRequestException(
          "An appointment action or status is required.",
        );
      if (
        dto.action !== "reschedule" &&
        (dto.appointmentDate !== undefined || dto.appointmentTime !== undefined)
      )
        throw new BadRequestException(
          "Use action reschedule to change the date and time.",
        );
      const decision =
        dto.action === "approveCancellation" ||
        dto.action === "rejectCancellation" ||
        (row.status === "CancelRequested" && dto.status === "Scheduled") ||
        (row.status === "CancelRequested" && dto.status === "Cancelled");
      if (
        patient &&
        (decision || dto.status === "Completed" || dto.status === "Scheduled")
      )
        throw new ForbiddenException(
          "Patients cannot review cancellation requests or complete appointments.",
        );
      if (
        dto.action === "reschedule" &&
        ![Role.Patient, Role.Receptionist].includes(u.role)
      )
        throw new ForbiddenException(
          "Only Patients and Receptionists can reschedule appointments.",
        );
      if (row.status === "Completed" || row.status === "Cancelled")
        throw new BadRequestException(
          "Completed or cancelled appointments cannot be changed through this process.",
        );
      const hasRecord = await m.existsBy(MedicalRecord, { appointmentId: id });
      let action: string,
        message: string,
        auditReason = reason || "",
        emergency = dto.emergency === true;
      if (dto.action === "reschedule") {
        if (row.status !== "Scheduled")
          throw new ConflictException(
            "Review the pending cancellation request before rescheduling.",
          );
        if (hasRecord)
          throw new ConflictException(
            "Appointments with medical records cannot be rescheduled.",
          );
        const now = Date.now(),
          original = requireFuture(
            row.appointmentDate,
            row.appointmentTime,
            now,
          );
        if (patient && requiresCancellationReview(original, now))
          throw new BadRequestException(
            "Within 24 hours, request cancellation or contact the receptionist to reschedule.",
          );
        if (!dto.appointmentDate || !dto.appointmentTime)
          throw new BadRequestException(
            "Rescheduling requires appointmentDate and appointmentTime.",
          );
        requireFuture(dto.appointmentDate, dto.appointmentTime, now);
        if (!reason)
          throw new BadRequestException(
            "Provide a reason for rescheduling in cancellationReason.",
          );
        if (dto.emergency !== undefined)
          throw new BadRequestException(
            "Emergency applies only to a cancellation request.",
          );
        row.appointmentDate = dto.appointmentDate;
        row.appointmentTime = dto.appointmentTime;
        action = "Rescheduled";
        message = `Appointment rescheduled to ${row.appointmentDate} ${row.appointmentTime} (Asia/Manila). Reason: ${reason}`;
      } else if (decision) {
        if (row.status !== "CancelRequested")
          throw new ConflictException(
            "There is no pending cancellation request.",
          );
        if (!reason)
          throw new BadRequestException(
            "Provide a reason for approving or rejecting the request.",
          );
        if (dto.emergency !== undefined)
          throw new BadRequestException(
            "A reviewer cannot change the patient emergency flag.",
          );
        const approve =
          dto.action === "approveCancellation" || dto.status === "Cancelled";
        if (approve) {
          requireFuture(row.appointmentDate, row.appointmentTime);
          if (hasRecord)
            throw new ConflictException(
              "An appointment with a medical record cannot be cancelled.",
            );
        }
        row.status = approve ? "Cancelled" : "Scheduled";
        action = approve ? "CancellationApproved" : "CancellationRejected";
        emergency = row.cancellationRequest?.emergency === true;
        row.cancellationDecision = {
          decision: approve ? "Approved" : "Rejected",
          reason,
          performedBy: u.userId,
          performedAt: new Date().toISOString(),
        };
        message = `Cancellation ${approve ? "approved" : "rejected"}. Reason: ${reason}`;
      } else if (dto.status === "Completed") {
        if (row.status !== "Scheduled")
          throw new ConflictException(
            "Reject or resolve the pending cancellation request before completing the visit.",
          );
        if (dto.cancellationReason !== undefined || dto.emergency !== undefined)
          throw new BadRequestException(
            "Cancellation fields do not apply to completion.",
          );
        if (!hasRecord)
          throw new ConflictException(
            "Create a medical record before completing the appointment.",
          );
        row.status = "Completed";
        action = "Completed";
        auditReason = "Visit completed with a medical record.";
        message = "Appointment status changed to Completed.";
      } else if (
        dto.status === "Cancelled" ||
        dto.status === "CancelRequested"
      ) {
        if (row.status !== "Scheduled")
          throw new ConflictException(
            "A cancellation request is already pending.",
          );
        const now = Date.now(),
          instant = requireFuture(
            row.appointmentDate,
            row.appointmentTime,
            now,
          );
        if (hasRecord)
          throw new ConflictException(
            "An appointment with a medical record cannot be cancelled.",
          );
        if (!patient && dto.status === "CancelRequested")
          throw new ForbiddenException(
            "Staff should review requests or cancel directly with a reason.",
          );
        const request =
          patient &&
          (requiresCancellationReview(instant, now) ||
            dto.status === "CancelRequested");
        if ((request || !patient) && !reason)
          throw new BadRequestException("A cancellation reason is required.");
        if (!patient && dto.emergency !== undefined)
          throw new BadRequestException(
            "The emergency flag belongs to patient cancellation requests.",
          );
        auditReason =
          reason || "Not provided; patient gave at least 24 hours notice.";
        if (request) {
          row.status = "CancelRequested";
          row.cancellationRequest = {
            reason: auditReason,
            emergency,
            requestedBy: u.userId,
            requestedAt: new Date().toISOString(),
          };
          row.cancellationDecision = null;
          action = "CancellationRequested";
          message = `${emergency ? "Emergency c" : "C"}ancellation request received. Your slot remains reserved until approved. No automatic penalty applies.`;
        } else {
          row.status = "Cancelled";
          row.cancellationDecision = {
            decision: "Cancelled",
            reason: auditReason,
            performedBy: u.userId,
            performedAt: new Date().toISOString(),
          };
          action = "Cancelled";
          message = `Appointment cancelled. Reason: ${auditReason}`;
        }
      } else
        throw new BadRequestException(
          "Use a supported cancellation, completion, or rescheduling action.",
        );
      await m.save(row);
      await m.save(
        AppointmentAction,
        m.create(AppointmentAction, {
          appointmentId: id,
          originalAppointmentId: id,
          actorUserId: u.userId,
          action,
          reason: auditReason,
          isEmergency: emergency,
          performedAt: new Date(),
          details: {
            before,
            after: {
              status: row.status,
              date: row.appointmentDate,
              time: row.appointmentTime,
            },
            patientId: row.patientId,
            doctorId: row.doctorId,
            request: row.cancellationRequest,
            decision: row.cancellationDecision,
          },
        }),
      );
      await this.notify(m, row, message.slice(0, 255));
      return row;
    });
  }
  async remove(id: number, u: Actor) {
    await this.db.transaction(async (m) => {
      const row = await this.get(id, u, m, true);
      if (
        row.status !== "Cancelled" ||
        (await m.existsBy(MedicalRecord, { appointmentId: id }))
      )
        throw new ConflictException(
          "Only cancelled appointments without medical history may be deleted.",
        );
      // Notification messages are dependent reminders, not clinical records.
      await m.delete(Notification, { appointmentId: id });
      await m.delete(Appointment, id);
    });
  }
}
