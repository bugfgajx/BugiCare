const { test } = require("node:test"),
  assert = require("node:assert/strict");
const {
  appointmentInstant,
  requireFuture,
  requiresCancellationReview,
  DAY_MS,
} = require("../dist/src/appointments/clinic-time");
test("Manila appointment instant does not depend on server timezone", () => {
  const expected = Date.parse("2030-01-01T02:00:00Z");
  for (const zone of ["UTC", "America/New_York", "Asia/Manila"]) {
    const old = process.env.TZ;
    try {
      process.env.TZ = zone;
      assert.equal(appointmentInstant("2030-01-01", "10:00:00"), expected);
    } finally {
      if (old === undefined) delete process.env.TZ;
      else process.env.TZ = old;
    }
  }
});
test("Reject past dates, earlier today, exact now and invalid calendar dates", () => {
  const now = Date.parse("2030-01-01T02:00:00Z");
  for (const [date, time] of [
    ["2001-01-01", "10:00:00"],
    ["2030-01-01", "09:59:00"],
    ["2030-01-01", "10:00:00"],
    ["2030-02-30", "11:00:00"],
  ])
    assert.throws(() => requireFuture(date, time, now), { status: 400 });
  assert.doesNotThrow(() => requireFuture("2030-01-01", "10:01:00", now));
});
test("Exactly 24 hours permits immediate cancellation; one millisecond less requires review", () => {
  const now = Date.parse("2030-01-01T02:00:00Z");
  assert.equal(requiresCancellationReview(now + DAY_MS, now), false);
  assert.equal(requiresCancellationReview(now + DAY_MS - 1, now), true);
  assert.equal(requiresCancellationReview(now + DAY_MS + 1, now), false);
});
