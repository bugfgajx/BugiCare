import React, { useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { AuthProvider, useAuth } from "./auth";
import { api } from "./api";
import { useAction, useResource } from "./hooks";
import { roleLabel, type Page, type Appointment, type Role } from "./types";
import "./style.css";
import { AppointmentActions } from "./appointment-actions";
import { clinicNow, validateBooking } from "./clinic-time";

type Row = Record<string, any>;
type Field = {
  key: string;
  label: string;
  type?: string;
  max?: number;
  options?: string[];
  optional?: boolean;
};
const patientFields: Field[] = [
  { key: "firstName", label: "First name", max: 50 },
  { key: "lastName", label: "Last name", max: 50 },
  { key: "dateOfBirth", label: "Date of birth", type: "date" },
  { key: "gender", label: "Gender", options: ["Male", "Female", "Other"] },
  { key: "phoneNumber", label: "Phone number", type: "tel", max: 15 },
  { key: "email", label: "Email", type: "email", max: 100 },
  { key: "address", label: "Address", max: 255 },
];
const doctorFields: Field[] = [
  ...patientFields.slice(0, 2),
  { key: "specialization", label: "Specialization", max: 100 },
  ...patientFields.slice(4, 6),
];
const recordFields: Field[] = [
  { key: "diagnosis", label: "Diagnosis", max: 255 },
  { key: "treatment", label: "Treatment", max: 255 },
  {
    key: "notes",
    label: "Notes",
    type: "textarea",
    max: 10000,
    optional: true,
  },
];
function Notice({ error, message }: { error?: string; message?: string }) {
  return (
    <>
      {error && (
        <div className="notice error" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="notice success" role="status">
          {message}
        </div>
      )}
    </>
  );
}
function Fields({
  fields,
  values,
  setValues,
}: {
  fields: Field[];
  values: Row;
  setValues: (v: Row) => void;
}) {
  return (
    <>
      {fields.map((f) => (
        <label key={f.key}>
          {f.label}
          {f.optional ? " (optional)" : ""}
          {f.options ? (
            <select
              required
              value={values[f.key] ?? ""}
              onChange={(e) =>
                setValues({ ...values, [f.key]: e.target.value })
              }
            >
              <option value="">Choose…</option>
              {f.options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          ) : f.type === "textarea" ? (
            <textarea
              maxLength={f.max}
              value={values[f.key] ?? ""}
              onChange={(e) =>
                setValues({ ...values, [f.key]: e.target.value })
              }
            />
          ) : (
            <input
              onInput={(e) =>
                setValues({ ...values, [f.key]: e.currentTarget.value })
              }
              type={f.type || "text"}
              required={!f.optional}
              min={
                f.key === "appointmentDate"
                  ? clinicNow().date
                  : f.key === "appointmentTime" &&
                      values.appointmentDate === clinicNow().date
                    ? clinicNow().time
                    : undefined
              }
              maxLength={f.max}
              minLength={f.key === "password" ? 12 : undefined}
              max={
                f.key === "dateOfBirth"
                  ? new Date().toLocaleDateString("en-CA")
                  : undefined
              }
              pattern={f.type === "tel" ? "[+0-9 \\(\\)\\-]{7,15}" : undefined}
              value={values[f.key] ?? ""}
              onChange={(e) =>
                setValues({ ...values, [f.key]: e.target.value })
              }
            />
          )}
        </label>
      ))}
    </>
  );
}
function Modal({
  title,
  close,
  children,
  busy = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <header>
        <h2>{title}</h2>
        <button
          className="secondary"
          type="button"
          disabled={busy}
          onClick={close}
          aria-label="Close dialog"
        >
          Close
        </button>
      </header>
      {children}
    </dialog>
  );
}
function Login() {
  const auth = useAuth(),
    action = useAction();
  const [register, setRegister] = useState(false),
    [values, setValues] = useState<Row>({});
  return (
    <main className="login">
      <section className="intro">
        <span className="brand">BugiCare</span>
        <h1>
          Your clinic,
          <br />
          connected.
        </h1>
        <p>Appointments, patient information, and care records in one place.</p>
        <small>ITEC 116 · Local demonstration system</small>
      </section>
      <section className="login-form">
        <h2>{register ? "Create a patient account" : "Welcome back"}</h2>
        <p>
          {register
            ? "Register your patient profile and sign-in credentials."
            : "Sign in with your BugiCare account."}
        </p>
        <Notice error={action.error || auth.error} message={action.message} />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            action.run(
              async () => {
                if (register) {
                  await api("/auth/register", {
                    method: "POST",
                    token: null,
                    body: values,
                  });
                  setRegister(false);
                  setValues({ email: values.email });
                } else
                  await auth.login(
                    values.email,
                    values.password,
                    values.otp || "",
                  );
              },
              register ? "Account created. You can now sign in." : "",
            );
          }}
        >
          <fieldset disabled={action.busy}>
            <Fields
              fields={
                register
                  ? [
                      ...patientFields,
                      {
                        key: "password",
                        label: "Password",
                        type: "password",
                        max: 72,
                      },
                    ]
                  : [
                      { key: "email", label: "Email", type: "email" },
                      { key: "password", label: "Password", type: "password" },
                      {
                        key: "otp",
                        label: "Authenticator code",
                        optional: true,
                        max: 6,
                      },
                    ]
              }
              values={values}
              setValues={setValues}
            />
            {register && (
              <small>
                Password: 12–72 ASCII characters, including uppercase, lowercase
                and a number.
              </small>
            )}
            <button type="submit">
              {action.busy
                ? "Please wait…"
                : register
                  ? "Create account"
                  : "Sign in"}
            </button>
          </fieldset>
        </form>
        <button
          className="link"
          onClick={() => {
            setRegister(!register);
            setValues({});
            action.clear();
          }}
        >
          {register ? "Back to sign in" : "New patient? Create an account"}
        </button>
      </section>
    </main>
  );
}

// Load every API page for selectors; never silently omit records beyond page one.
function Picker({
  path,
  label,
  value,
  onChange,
  describe,
}: {
  path: string;
  label: string;
  value: number | string;
  onChange: (r: Row) => void;
  describe: (r: Row) => string;
}) {
  const [rows, setRows] = useState<Row[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true);
  useEffect(() => {
    const c = new AbortController();
    setLoading(true);
    setError("");
    (async () => {
      const all: Row[] = [];
      let page = 1,
        total = 0;
      do {
        const result = await api<Page<Row>>(
          `${path}${path.includes("?") ? "&" : "?"}page=${page++}&limit=100`,
          { signal: c.signal },
        );
        all.push(...result.data);
        total = result.total;
        if (!result.data.length) break;
      } while (all.length < total);
      if (!c.signal.aborted) setRows(all);
    })()
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!c.signal.aborted) setLoading(false);
      });
    return () => c.abort();
  }, [path]);
  const id = (r: Row) =>
    r[
      path.startsWith("/patients")
        ? "patientId"
        : path.startsWith("/doctors")
          ? "doctorId"
          : "appointmentId"
    ];
  return (
    <label>
      {label}
      <select
        required
        disabled={loading || !!error}
        value={value || ""}
        onChange={(e) => {
          const row = rows.find((r) => id(r) === Number(e.target.value));
          if (row) onChange(row);
        }}
      >
        <option value="">{loading ? "Loading…" : "Choose…"}</option>
        {rows.map((r) => (
          <option key={id(r)} value={id(r)}>
            {describe(r)}
          </option>
        ))}
      </select>
      {!loading && !rows.length && !error && (
        <small>No available entries.</small>
      )}
      <Notice error={error} />
    </label>
  );
}
const name = (r: Row) =>
  `#${r.patientId || r.doctorId} · ${r.firstName} ${r.lastName}`;
const apptName = (r: Row) =>
  `#${r.appointmentId} · ${r.appointmentDate} ${r.appointmentTime} · Patient #${r.patientId}`;
const config = {
  patients: {
    title: "Patients",
    id: "patientId",
    fields: patientFields,
    columns: ["patientId", "firstName", "lastName", "email", "phoneNumber"],
  },
  doctors: {
    title: "Doctors",
    id: "doctorId",
    fields: doctorFields,
    columns: ["doctorId", "firstName", "lastName", "specialization", "email"],
  },
  appointments: {
    title: "Appointments",
    id: "appointmentId",
    fields: [],
    columns: [
      "appointmentId",
      "patientId",
      "doctorId",
      "appointmentDate",
      "appointmentTime",
      "reason",
      "status",
    ],
  },
  "medical-records": {
    title: "Medical records",
    id: "recordId",
    fields: recordFields,
    columns: [
      "recordId",
      "patientId",
      "appointmentId",
      "visitDate",
      "diagnosis",
    ],
  },
  notifications: {
    title: "Notifications",
    id: "notificationId",
    fields: [],
    columns: [
      "notificationId",
      "patientId",
      "appointmentId",
      "message",
      "status",
      "isRead",
    ],
  },
};
type Entity = keyof typeof config;
const label = (s: string) =>
  s
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (c) => c.toUpperCase())
    .replace(/ Id$/, " ID");
function Editor({
  entity,
  row,
  close,
  saved,
}: {
  entity: Entity;
  row: Row | null;
  close: () => void;
  saved: () => void;
}) {
  const { user } = useAuth();
  const c = config[entity],
    action = useAction();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [v, setV] = useState<Row>(() =>
    Object.fromEntries(c.fields.map((f) => [f.key, row?.[f.key] ?? ""])),
  );
  const [appointment, setAppointment] = useState<Row | null>(null);
  const existing = useResource<Appointment>(
    entity === "medical-records" && row
      ? `/appointments/${row.appointmentId}`
      : null,
  );
  const editable =
    entity !== "medical-records" ||
    !row ||
    existing.data?.status === "Scheduled";
  const selectionReady =
    entity === "appointments"
      ? !!v.doctorId && (user!.role === "Patient" || !!v.patientId)
      : (entity === "medical-records" && !row) || entity === "notifications"
        ? !!appointment
        : true;
  async function submit() {
    let body: Row = { ...v };
    if (entity === "appointments")
      body = {
        ...v,
        patientId:
          user!.role === "Patient" ? user!.patientId : Number(v.patientId),
        doctorId: Number(v.doctorId),
        appointmentTime: v.appointmentTime + ":00",
      };
    if (entity === "medical-records" && !row)
      body = {
        ...v,
        patientId: appointment?.patientId,
        doctorId: appointment?.doctorId,
        appointmentId: appointment?.appointmentId,
        visitDate: appointment?.appointmentDate,
      };
    if (entity === "notifications")
      body = {
        patientId: appointment?.patientId,
        appointmentId: appointment?.appointmentId,
        message: v.message,
        notificationType: "InApp",
      };
    const ok = await action.run(async () => {
      if (entity === "appointments")
        validateBooking(v.appointmentDate, v.appointmentTime);
      await api(`/${entity}${row ? "/" + row[c.id] : ""}`, {
        method: row ? (entity === "doctors" ? "PUT" : "PATCH") : "POST",
        body,
      });
    }, "Saved.");
    if (ok) saved();
  }
  return (
    <Modal
      title={`${row ? "View / edit" : "Add"} ${c.title.toLowerCase()}`}
      close={close}
      busy={action.busy}
    >
      <Notice error={action.error || existing.error} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <fieldset disabled={action.busy || !editable}>
          <Fields fields={c.fields} values={v} setValues={setV} />
          {entity === "appointments" && (
            <>
              {user!.role === "Receptionist" && (
                <Picker
                  path="/patients"
                  label="Patient"
                  value={v.patientId}
                  onChange={(r) => setV({ ...v, patientId: r.patientId })}
                  describe={name}
                />
              )}
              <Picker
                path="/doctors"
                label="Doctor"
                value={v.doctorId}
                onChange={(r) => setV({ ...v, doctorId: r.doctorId })}
                describe={name}
              />
              <Fields
                fields={[
                  {
                    key: "appointmentDate",
                    label: "Appointment date",
                    type: "date",
                  },
                  {
                    key: "appointmentTime",
                    label: "Appointment time (Asia/Manila)",
                    type: "time",
                  },
                  { key: "reason", label: "Reason", max: 255 },
                ]}
                values={v}
                setValues={setV}
              />
            </>
          )}
          {((entity === "medical-records" && !row) ||
            entity === "notifications") && (
            <Picker
              path={
                entity === "medical-records"
                  ? "/appointments?status=Scheduled"
                  : "/appointments"
              }
              label="Appointment"
              value={appointment?.appointmentId || ""}
              onChange={setAppointment}
              describe={apptName}
            />
          )}
          {entity === "notifications" && (
            <Fields
              fields={[{ key: "message", label: "Message", max: 255 }]}
              values={v}
              setValues={setV}
            />
          )}
          {editable && (
            <button type="submit" disabled={!selectionReady}>
              {action.busy ? "Saving…" : "Save"}
            </button>
          )}
        </fieldset>
        {entity === "medical-records" && row && (
          <>
            <p>
              Appointment #{row.appointmentId} · Patient #{row.patientId} ·{" "}
              {row.visitDate}
            </p>
            {existing.loading ? (
              <p role="status">Checking appointment status…</p>
            ) : existing.error ? (
              <button
                type="button"
                className="secondary"
                onClick={existing.reload}
              >
                Retry status check
              </button>
            ) : !editable ? (
              <p>This completed record is read-only.</p>
            ) : (
              <button
                type="button"
                className="danger"
                disabled={action.busy}
                onClick={() => {
                  setDeleteOpen(true);
                }}
              >
                Delete draft record
              </button>
            )}
          </>
        )}
      </form>
      {deleteOpen && (
        <Confirm
          row={row!}
          entity={entity}
          close={() => setDeleteOpen(false)}
          saved={saved}
        />
      )}
    </Modal>
  );
}
function Confirm({
  entity,
  row,
  close,
  saved,
}: {
  entity: Entity;
  row: Row;
  close: () => void;
  saved: () => void;
}) {
  const action = useAction();
  return (
    <Modal title="Confirm deletion" close={close} busy={action.busy}>
      <p>
        Delete {entity} #{row[config[entity].id]}? This cannot be undone. The
        API protects records with linked history.
      </p>
      <Notice error={action.error} />
      <div className="actions">
        <button className="secondary" disabled={action.busy} onClick={close}>
          Keep record
        </button>
        <button
          className="danger"
          disabled={action.busy}
          onClick={async () => {
            if (
              await action.run(async () => {
                await api(`/${entity}/${row[config[entity].id]}`, {
                  method: "DELETE",
                });
              }, "Deleted.")
            )
              saved();
          }}
        >
          {action.busy ? "Deleting…" : "Delete permanently"}
        </button>
      </div>
    </Modal>
  );
}
function Listing({ entity }: { entity: Entity }) {
  const { user } = useAuth(),
    role = user!.role,
    c = config[entity];
  const [page, setPage] = useState(1),
    [status, setStatus] = useState(""),
    [editor, setEditor] = useState<Row | null | undefined>(undefined),
    [deleting, setDeleting] = useState<Row | null>(null);
  const r = useResource<Page<Row>>(
      `/${entity}?page=${page}&limit=10${status ? "&status=" + status : ""}`,
    ),
    action = useAction();
  useEffect(() => {
    if (r.data && !r.data.data.length && page > 1)
      setPage(Math.max(1, Math.ceil(r.data.total / 10)));
  }, [r.data, page]);
  const canCreate =
    entity === "patients"
      ? ["Admin", "Receptionist"].includes(role)
      : entity === "doctors"
        ? role === "Admin"
        : entity === "appointments"
          ? ["Receptionist", "Patient"].includes(role)
          : entity === "medical-records"
            ? role === "Dentist"
            : role === "Receptionist";
  const saved = () => {
    setEditor(undefined);
    setDeleting(null);
    r.reload();
  };
  async function update(row: Row, body: Row) {
    await action.run(async () => {
      await api(`/${entity}/${row[c.id]}`, { method: "PATCH", body });
      r.reload();
    }, "Updated successfully.");
  }
  return (
    <>
      <header className="page-heading">
        <div>
          <h1>{c.title}</h1>
          <p>
            {entity === "appointments"
              ? "Clinic time: Asia/Manila (PHT, UTC+08:00). Late cancellation requests keep the slot reserved until approval."
              : entity === "medical-records"
                ? "Your assigned patients’ records. Completed records are read-only."
                : entity === "notifications"
                  ? "In-app reminders. Delivery status and read status are separate."
                  : "Manage clinic information."}
          </p>
        </div>
        {canCreate && (
          <button onClick={() => setEditor(null)}>
            Add{" "}
            {entity === "medical-records"
              ? "record"
              : entity === "notifications"
                ? "notification"
                : entity.slice(0, -1)}
          </button>
        )}
      </header>
      <Notice error={r.error || action.error} message={action.message} />
      <div className="toolbar">
        {entity === "appointments" && (
          <label>
            Status
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              {["Scheduled", "CancelRequested", "Completed", "Cancelled"].map(
                (s) => (
                  <option key={s}>{s}</option>
                ),
              )}
            </select>
          </label>
        )}
        <button className="secondary" onClick={r.reload} disabled={r.loading}>
          Refresh
        </button>
      </div>
      {r.loading ? (
        <p role="status">Loading {c.title.toLowerCase()}…</p>
      ) : (
        r.data && (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    {c.columns.map((k) => (
                      <th key={k}>{label(k)}</th>
                    ))}
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {r.data.data.map((row) => (
                    <tr key={row[c.id]}>
                      {c.columns.map((k) => (
                        <td key={k}>
                          {k === "isRead"
                            ? row[k]
                              ? "Read"
                              : "Unread"
                            : String(row[k] ?? "—")}
                        </td>
                      ))}
                      <td>
                        <div className="actions">
                          {(entity === "patients" || entity === "doctors") && (
                            <button
                              className="secondary"
                              onClick={() =>
                                setEditor({
                                  ...row,
                                  __readonly: !(entity === "patients"
                                    ? role === "Receptionist"
                                    : role === "Admin"),
                                })
                              }
                            >
                              View
                              {(
                                entity === "patients"
                                  ? role === "Receptionist"
                                  : role === "Admin"
                              )
                                ? " / edit"
                                : ""}
                            </button>
                          )}
                          {entity === "medical-records" && (
                            <button
                              className="secondary"
                              onClick={() => setEditor(row)}
                            >
                              View / edit
                            </button>
                          )}
                          {entity === "appointments" && (
                            <AppointmentActions
                              row={row as Appointment}
                              refresh={() => {
                                action.run(
                                  async () => r.reload(),
                                  "Appointment updated successfully.",
                                );
                              }}
                            />
                          )}
                          {entity === "appointments" &&
                            row.status === "Scheduled" &&
                            role !== "Patient" && (
                              <button
                                className="secondary"
                                disabled={action.busy}
                                onClick={() =>
                                  update(row, { status: "Completed" })
                                }
                              >
                                Complete
                              </button>
                            )}
                          {entity === "notifications" &&
                            role === "Patient" &&
                            !row.isRead && (
                              <button
                                className="secondary"
                                disabled={action.busy}
                                onClick={() => update(row, { isRead: true })}
                              >
                                Mark as read
                              </button>
                            )}
                          {((entity === "patients" &&
                            ["Admin", "Receptionist"].includes(role)) ||
                            (entity === "doctors" && role === "Admin") ||
                            (entity === "appointments" &&
                              row.status === "Cancelled" &&
                              ["Admin", "Receptionist"].includes(role)) ||
                            (entity === "notifications" &&
                              role === "Receptionist")) && (
                            <button
                              className="danger subtle"
                              onClick={() => setDeleting(row)}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!r.data.data.length && (
                <p className="empty">No records found.</p>
              )}
            </div>
            <div className="pagination">
              <span>
                {r.data.total} records · Page {page} of{" "}
                {Math.max(1, Math.ceil(r.data.total / 10))}
              </span>
              <button
                className="secondary"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <button
                className="secondary"
                disabled={page * 10 >= r.data.total}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          </>
        )
      )}
      {editor !== undefined &&
        (editor?.__readonly ? (
          <Modal
            title={c.title + " details"}
            close={() => setEditor(undefined)}
          >
            <dl>
              {c.fields.map((f) => (
                <React.Fragment key={f.key}>
                  <dt>{f.label}</dt>
                  <dd>{editor[f.key]}</dd>
                </React.Fragment>
              ))}
            </dl>
          </Modal>
        ) : (
          <Editor
            entity={entity}
            row={editor}
            close={() => setEditor(undefined)}
            saved={saved}
          />
        ))}
      {deleting && (
        <Confirm
          entity={entity}
          row={deleting}
          close={() => setDeleting(null)}
          saved={saved}
        />
      )}
    </>
  );
}
const access: Record<string, Role[]> = {
  dashboard: ["Admin", "Receptionist", "Dentist", "Patient"],
  patients: ["Admin", "Receptionist"],
  profile: ["Patient"],
  doctors: ["Admin", "Receptionist", "Dentist", "Patient"],
  appointments: ["Admin", "Receptionist", "Dentist", "Patient"],
  "medical-records": ["Dentist"],
  notifications: ["Receptionist", "Patient"],
};
function Profile() {
  const { user } = useAuth(),
    r = useResource<Row>(`/patients/${user!.patientId}`);
  return (
    <>
      <h1>My profile</h1>
      <p>Contact the clinic receptionist to update your profile.</p>
      <Notice error={r.error} />
      {r.loading ? (
        <p role="status">Loading profile…</p>
      ) : (
        r.data && (
          <section className="panel">
            <dl>
              {patientFields.map((f) => (
                <React.Fragment key={f.key}>
                  <dt>{f.label}</dt>
                  <dd>{r.data![f.key]}</dd>
                </React.Fragment>
              ))}
            </dl>
          </section>
        )
      )}
    </>
  );
}
function Count({ entity }: { entity: Entity }) {
  const r = useResource<Page<Row>>(`/${entity}?limit=1`);
  return (
    <a className="card" href={"#" + entity}>
      <span>{config[entity].title}</span>
      <strong>
        {r.loading ? "…" : r.error ? "Unavailable" : (r.data?.total ?? 0)}
      </strong>
      {r.error && <small>{r.error}</small>}
      <span>Open →</span>
    </a>
  );
}
function Dashboard() {
  const { user } = useAuth();
  return (
    <>
      <h1>Dashboard</h1>
      <p>Welcome to BugiCare. Signed in as {roleLabel(user!.role)}.</p>
      <div className="cards">
        {(Object.keys(config) as Entity[])
          .filter((e) => access[e].includes(user!.role))
          .map((e) => (
            <Count key={e} entity={e} />
          ))}
      </div>
      <section className="panel">
        <h2>Your workspace</h2>
        <p>
          Use the navigation to manage the information available to your role.
          Counts and records come directly from the clinic database.
        </p>
        {user!.role === "Dentist" && (
          <p>
            Create a medical record for a scheduled appointment before marking
            the visit complete.
          </p>
        )}
        {user!.role === "Patient" && (
          <p>
            You can book or cancel your appointments and read clinic
            notifications.
          </p>
        )}
        <p className="muted">
          Use fictional information for this classroom demonstration.
        </p>
      </section>
    </>
  );
}
function App() {
  const auth = useAuth(),
    [route, setRoute] = useState(location.hash.slice(1) || "dashboard");
  useEffect(() => {
    const fn = () => setRoute(location.hash.slice(1) || "dashboard");
    window.addEventListener("hashchange", fn);
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  if (auth.loading)
    return (
      <main className="loading" role="status">
        Opening BugiCare…
      </main>
    );
  if (!auth.user) return <Login />;
  const allowed = access[route]?.includes(auth.user.role);
  return (
    <div className="shell">
      <aside>
        <a className="brand" href="#dashboard">
          BugiCare
        </a>
        <span className="role">{roleLabel(auth.user.role)}</span>
        <nav aria-label="Main navigation">
          {Object.keys(access)
            .filter((k) => access[k].includes(auth.user!.role))
            .map((k) => (
              <a
                key={k}
                className={route === k ? "active" : ""}
                aria-current={route === k ? "page" : undefined}
                href={"#" + k}
              >
                {k === "profile"
                  ? "My profile"
                  : k === "dashboard"
                    ? "Dashboard"
                    : config[k as Entity].title}
              </a>
            ))}
        </nav>
        <div className="account">
          <small>{auth.user.email}</small>
          <button className="secondary" onClick={auth.logout}>
            Sign out
          </button>
        </div>
      </aside>
      <main className="content" key={`${auth.user.userId}-${route}`}>
        {!allowed ? (
          <>
            <h1>Page unavailable</h1>
            <p>Your role does not have access to this page.</p>
            <a href="#dashboard">Go to dashboard</a>
          </>
        ) : route === "dashboard" ? (
          <Dashboard />
        ) : route === "profile" ? (
          <Profile />
        ) : (
          <Listing entity={route as Entity} />
        )}
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <AuthProvider>
    <App />
  </AuthProvider>,
);
