# Source reconciliation and design decisions

The supplied BugiCare brief was read in full. No separate final guideline file or submitted Labs 03–06 was attached. Other available attachments concerned dental animations and were not used as design sources. This implementation preserves the brief's five entities, relationships, ten original routes and four roles. Exact alignment with missing files remains unverified.

| Decision | Reason |
| --- | --- |
| Add UserAccount with unique nullable PatientID/DoctorID | Credentials are separate; a CHECK constraint enforces role/profile combinations. |
| PascalCase SQL columns; camelCase JSON | Preserves database design and the requested API format. |
| Doctor is the role name | Doctor/Dentist are used interchangeably in the brief; actual Lab 06 was unavailable. |
| Patient reads own clinical records | Own permitted information includes clinical results. Scheduling staff cannot read diagnosis/treatment. |
| Admin/Receptionist manage scheduling; Doctor writes clinical records | Admin is not a universal bypass for clinical privacy. |
| Doctors access only assigned appointments/records | No patient directory access for doctors; these responses include patient IDs. |
| Registration atomically creates Patient and UserAccount | No self-promotion or partial registration. Existing receptionist-created profiles cannot self-claim accounts by email. |
| Profile email and account email are independent | A contact edit does not silently change login identity. No login-email/reset workflow is included. |
| Gender accepts Male, Female, Other | Documented validation while retaining VARCHAR(10); reconcile with actual labs later. |
| Appointment PATCH changes status only | Reschedule by cancelling and creating a new booking; IDs/date/time remain stable. |
| Scheduled is the active state | Nullable generated ActiveSlot plus unique doctor/date/time index prevents concurrent double booking. Completed/Cancelled slots do not reserve active capacity. |
| Time is HH:mm:00 | Minute-based exact slots; duration overlaps are outside scope. Dates/times are clinic-local values. |
| Complete only after a medical record; cancel only without one | Makes state transitions meaningful. Terminal states do not reopen. |
| Record is draft while Scheduled; immutable after Completed | Supports draft CRUD and protects completed history. VisitDate matches AppointmentDate. |
| Delete appointment only when Cancelled with no record | Dependent reminders are deleted transactionally. Other referenced entities return 409. |
| Notifications are inbox messages | SentDate is UTC creation time, not proof of SMS delivery. Status is Unread/Read; patients may mark their own messages Read. |
| bcrypt cost 12; passwords 12–72 ASCII characters | Avoids bcrypt byte truncation; requires uppercase, lowercase and a digit. |
| One-hour JWT; account rechecked per request | Deactivation takes effect immediately. Current database role determines access. |
| No frontend or paid integrations | Keeps coursework focused on the backend. |

## Limits and reconciliation

This is fictional-data coursework. Password reset, email verification, refresh tokens, clinical amendment/audit trails, production retention rules, availability calendars, appointment durations and multiple clinics are not implemented. The rate limiter is in memory and keyed by client IP and route for one local server. Deployment would require HTTPS, proxy configuration, a shared limiter and operational review.

When the submitted labs and final guidelines are supplied, compare fields, access rules, role names, statuses and report formatting. Extend this repository and record each difference instead of replacing the system.
