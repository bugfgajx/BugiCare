require("dotenv/config");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  mysql = require("mysql2/promise");
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3100/api/v1",
  checks = [];
async function call(method, path, token, body, expected = 200) {
  const r = await fetch(base + path, {
    method,
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text(),
    data = text ? JSON.parse(text) : null;
  assert.equal(r.status, expected, `${method} ${path}: ${text}`);
  if (expected >= 400) {
    assert.equal(data.success, false);
    assert.equal(data.statusCode, expected);
    assert.ok(data.errors.length);
    assert.ok(data.timestamp);
  }
  checks.push({ method, path, status: expected });
  return data;
}
function slot(hours, minutes = 0) {
  const d = new Date(Date.now() + (hours * 60 + minutes) * 60000 + 8 * 3600000);
  return {
    appointmentDate: d.toISOString().slice(0, 10),
    appointmentTime: d.toISOString().slice(11, 16) + ":00",
  };
}
async function main() {
  assert.match(
    process.env.DB_DATABASE || "",
    /^bugicare_policy_/,
    "Run only against an isolated bugicare_policy_* database.",
  );
  const db = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
  });
  try {
    const tokens = {};
    for (const name of ["admin", "receptionist", "doctor", "patient"])
      tokens[name] = (
        await call("POST", "/auth/login", null, {
          email: `${name}@bugicare.test`,
          password: process.env.SEED_PASSWORD,
        })
      ).accessToken;
    const p = tokens.patient,
      r = tokens.receptionist,
      d = tokens.doctor,
      a = tokens.admin;
    const patient = await call("GET", "/auth/me", p),
      doctor = await call("GET", "/auth/me", d),
      staff = await call("GET", "/auth/me", r);
    const fixture = {
      patientId: patient.patientId,
      doctorId: doctor.doctorId,
      reason: "Fictional cancellation policy test",
    };
    const book = (hours, minutes = 0) =>
      call(
        "POST",
        "/appointments",
        p,
        { ...fixture, ...slot(hours, minutes) },
        201,
      );
    const patch = (id, body, token = p, status = 200) =>
      call("PATCH", `/appointments/${id}`, token, body, status);
    await call(
      "POST",
      "/appointments",
      p,
      {
        ...fixture,
        appointmentDate: "2001-01-01",
        appointmentTime: "10:00:00",
      },
      400,
    );
    await call(
      "POST",
      "/appointments",
      p,
      {
        ...fixture,
        appointmentDate: slot(0).appointmentDate,
        appointmentTime: "00:00:00",
      },
      400,
    );
    const future = await book(48);
    await call(
      "POST",
      "/appointments",
      p,
      {
        ...fixture,
        appointmentDate: future.appointmentDate,
        appointmentTime: future.appointmentTime,
      },
      409,
    );
    assert.equal(
      (
        await patch(future.appointmentId, {
          status: "Cancelled",
          cancellationReason: "Plans changed",
        })
      ).status,
      "Cancelled",
    );
    const reused = await call(
      "POST",
      "/appointments",
      p,
      {
        ...fixture,
        appointmentDate: future.appointmentDate,
        appointmentTime: future.appointmentTime,
      },
      201,
    );
    const late = await book(6);
    await patch(late.appointmentId, { status: "Cancelled" }, p, 400);
    let pending = await patch(late.appointmentId, {
      status: "Cancelled",
      cancellationReason: "Fictional emergency",
      emergency: true,
    });
    assert.equal(pending.status, "CancelRequested");
    assert.equal(pending.cancellationRequest.emergency, true);
    assert.equal(pending.cancellationRequest.requestedBy, patient.userId);
    await call(
      "POST",
      "/appointments",
      p,
      {
        ...fixture,
        appointmentDate: late.appointmentDate,
        appointmentTime: late.appointmentTime,
      },
      409,
    );
    await patch(
      late.appointmentId,
      { action: "approveCancellation", cancellationReason: "Self approval" },
      p,
      403,
    );
    const approved = await patch(
      late.appointmentId,
      {
        action: "approveCancellation",
        cancellationReason: "Emergency approved",
      },
      r,
    );
    assert.equal(approved.status, "Cancelled");
    assert.equal(approved.cancellationDecision.performedBy, staff.userId);
    await call(
      "POST",
      "/appointments",
      p,
      {
        ...fixture,
        appointmentDate: late.appointmentDate,
        appointmentTime: late.appointmentTime,
      },
      201,
    );
    await patch(
      late.appointmentId,
      { action: "approveCancellation", cancellationReason: "Replay" },
      r,
      400,
    );
    const reject = await book(7);
    await patch(reject.appointmentId, {
      status: "CancelRequested",
      cancellationReason: "Fictional request",
    });
    assert.equal(
      (
        await patch(
          reject.appointmentId,
          {
            action: "rejectCancellation",
            cancellationReason: "Please contact clinic",
          },
          d,
        )
      ).status,
      "Scheduled",
    );
    await call(
      "POST",
      "/appointments",
      p,
      {
        ...fixture,
        appointmentDate: reject.appointmentDate,
        appointmentTime: reject.appointmentTime,
      },
      409,
    );
    await patch(
      reject.appointmentId,
      {
        action: "reschedule",
        ...slot(50),
        cancellationReason: "Bypass late review",
      },
      p,
      400,
    );
    await patch(reject.appointmentId, { status: "Cancelled" }, r, 400);
    const cancelled = await patch(
      reject.appointmentId,
      { status: "Cancelled", cancellationReason: "Doctor unavailable" },
      r,
    );
    assert.equal(cancelled.status, "Cancelled");
    const notices = await call("GET", `/notifications?limit=100`, p);
    assert.ok(
      notices.data.some(
        (n) =>
          n.appointmentId === reject.appointmentId &&
          n.message.includes("Doctor unavailable"),
      ),
    );
    const reschedule = await book(51);
    await patch(
      reschedule.appointmentId,
      {
        action: "reschedule",
        appointmentDate: "2001-01-01",
        appointmentTime: "10:00:00",
        cancellationReason: "Invalid",
      },
      p,
      400,
    );
    await patch(
      reschedule.appointmentId,
      {
        action: "reschedule",
        appointmentDate: slot(0).appointmentDate,
        appointmentTime: "00:00:00",
        cancellationReason: "Earlier today",
      },
      p,
      400,
    );
    await patch(
      reschedule.appointmentId,
      {
        action: "reschedule",
        appointmentDate: reused.appointmentDate,
        appointmentTime: reused.appointmentTime,
        cancellationReason: "Occupied",
      },
      p,
      409,
    );
    assert.equal(
      (await call("GET", `/appointments/${reschedule.appointmentId}`, p))
        .appointmentTime,
      reschedule.appointmentTime,
    );
    await patch(reschedule.appointmentId, {
      action: "reschedule",
      ...slot(60),
      cancellationReason: "New future slot",
    });
    const complete = await book(72);
    await call(
      "POST",
      "/medical-records",
      d,
      {
        patientId: fixture.patientId,
        doctorId: fixture.doctorId,
        appointmentId: complete.appointmentId,
        visitDate: complete.appointmentDate,
        diagnosis: "Fictional test",
        treatment: "Fictional test",
      },
      201,
    );
    await patch(complete.appointmentId, { status: "Completed" }, d);
    await patch(
      complete.appointmentId,
      { status: "Cancelled", cancellationReason: "Cannot cancel history" },
      r,
      400,
    );
    const past = await book(80);
    await db.execute(
      "UPDATE Appointment SET AppointmentDate='2001-01-01' WHERE AppointmentID=?",
      [past.appointmentId],
    );
    await patch(
      past.appointmentId,
      { status: "Cancelled", cancellationReason: "Past fixture" },
      p,
      400,
    );
    await patch(
      past.appointmentId,
      { status: "Cancelled", cancellationReason: "Past fixture" },
      r,
      400,
    );
    const other = await call(
      "POST",
      "/auth/register",
      null,
      {
        firstName: "Fictional",
        lastName: "Other",
        dateOfBirth: "2000-01-01",
        gender: "Other",
        phoneNumber: "09170000000",
        email: `policy-${Date.now()}@bugicare.test`,
        address: "Fictional only",
        password: process.env.SEED_PASSWORD,
      },
      201,
    );
    const otherToken = (
      await call("POST", "/auth/login", null, {
        email: other.email,
        password: process.env.SEED_PASSWORD,
      })
    ).accessToken;
    await patch(
      reused.appointmentId,
      { status: "Cancelled", cancellationReason: "Unauthorized" },
      otherToken,
      403,
    );
    const race = await book(9);
    await patch(race.appointmentId, {
      status: "Cancelled",
      cancellationReason: "Review race",
    });
    const decisions = await Promise.all(
      ["approveCancellation", "rejectCancellation"].map((action) =>
        fetch(base + `/appointments/${race.appointmentId}`, {
          method: "PATCH",
          headers: {
            Authorization: "Bearer " + r,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action,
            cancellationReason: "Concurrent review",
          }),
        }),
      ),
    );
    assert.equal(decisions.filter((x) => x.status === 200).length, 1);
    assert.ok(decisions.every((x) => [200, 400, 409].includes(x.status)));
    checks.push({ check: "Concurrent reviewers produce exactly one decision" });
    const [audit] = await db.execute(
      "SELECT * FROM AppointmentAction WHERE OriginalAppointmentID=? ORDER BY ActionID",
      [late.appointmentId],
    );
    assert.equal(audit.length, 2);
    assert.equal(audit[0].ActorUserID, patient.userId);
    assert.equal(audit[1].ActorUserID, staff.userId);
    assert.ok(audit.every((x) => x.PerformedAt));
    await call("DELETE", `/appointments/${late.appointmentId}`, r, null, 204);
    const [retained] = await db.execute(
      "SELECT * FROM AppointmentAction WHERE OriginalAppointmentID=?",
      [late.appointmentId],
    );
    assert.equal(retained.length, 2);
    assert.ok(retained.every((x) => x.AppointmentID === null));
    checks.push({ check: "Audit survives allowed appointment deletion" });
    const spec = await fetch(base + "/openapi.json").then((x) => x.json());
    assert.equal(
      Object.values(spec.paths).flatMap((v) =>
        Object.keys(v).filter((x) =>
          ["get", "post", "put", "patch", "delete"].includes(x),
        ),
      ).length,
      35,
    );
    checks.push({ check: "All 35 endpoint signatures preserved" });
    fs.writeFileSync(
      "docs/appointment-policy-results.json",
      JSON.stringify(
        {
          executedAt: new Date().toISOString(),
          passed: true,
          database: "Isolated fictional database",
          checks: checks.length,
          results: checks,
        },
        null,
        2,
      ),
    );
    console.log(`PASS: ${checks.length} appointment policy checks.`);
  } finally {
    await db.end();
  }
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
