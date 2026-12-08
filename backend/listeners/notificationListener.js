const parcelEvents = require("../events/parcelEvents");

// Listen for newly booked parcels and simulate an async SMS notification
parcelEvents.on("parcel-booked", async (payload) => {
  try {
    const startTs = new Date().toISOString();
    console.log(`[NOTIFY] start ${startTs}`);

    // Simulate a 2-second SMS gateway delay without blocking the HTTP response
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const doneTs = new Date().toISOString();
    console.log(
      `[NOTIFY] done ${doneTs} | SMS to ${payload.email || "customer"} for ${payload.trackingId} (${payload.destinationCity})`
    );
  } catch (err) {
    // Never allow a notification error to crash the server
    console.error("[NOTIFY] error:", err.message);
  }
});
