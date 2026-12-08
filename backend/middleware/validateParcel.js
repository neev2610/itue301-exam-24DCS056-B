// Validates parcel booking payload before any database query runs
function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType } = req.body;

  if (typeof destinationCity !== "string" || destinationCity.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: "destinationCity is required and must be a non-empty string"
    });
  }

  if (typeof weightKg !== "number" || !Number.isFinite(weightKg)) {
    return res.status(400).json({
      success: false,
      message: "weightKg is required and must be a valid number"
    });
  }

  const allowedServices = ["standard", "express"];
  if (serviceType !== undefined && !allowedServices.includes(serviceType)) {
    return res.status(400).json({
      success: false,
      message: "serviceType must be either 'standard' or 'express'"
    });
  }

  next();
}

module.exports = validateParcel;
