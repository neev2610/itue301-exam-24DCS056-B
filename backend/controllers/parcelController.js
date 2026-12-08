const Customer = require("../models/Customer");
const Hub = require("../models/Hub");
const Parcel = require("../models/Parcel");
const parcelEvents = require("../events/parcelEvents");

const FLOW = ["booked", "in-transit", "out-for-delivery", "delivered"];

// Supports lookup by trackingId (starts with 'SP') or MongoDB _id (triggers CastError on invalid ID)
async function findParcel(idParam) {
  if (typeof idParam === "string" && idParam.startsWith("SP")) {
    return Parcel.findOne({ trackingId: idParam });
  }
  return Parcel.findById(idParam);
}

// POST /api/v1/parcels - customer books a parcel
async function bookParcel(req, res, next) {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    if (!originHubId) {
      return res.status(400).json({
        success: false,
        message: "originHubId is required"
      });
    }

    // Verify origin hub exists and is operational
    const hub = await Hub.findById(originHubId);
    if (!hub || !hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: "Origin hub does not exist or is currently not operational"
      });
    }

    // Compute charge strictly on the server (ignore any client-sent charge)
    const chosenService = serviceType || "standard";
    const baseCharge = 50 + 20 * weightKg;
    const charge = Math.round(chosenService === "express" ? baseCharge * 1.5 : baseCharge);

    // Generate unique trackingId: SP + timestamp + 4 random digits
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const trackingId = `SP${Date.now()}${randomDigits}`;

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId,
      destinationCity: destinationCity.trim(),
      weightKg,
      serviceType: chosenService,
      charge,
      status: "booked"
    });

    // Emit async notification event without blocking the 201 HTTP response
    const customer = await Customer.findById(req.user.id).select("email").lean();
    parcelEvents.emit("parcel-booked", {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer ? customer.email : ""
    });

    return res.status(201).json({
      success: true,
      parcel
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/v1/parcels/my - customer views their own parcels
async function getMyParcels(req, res, next) {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate("originHubId", "name city");

    return res.status(200).json({
      success: true,
      parcels
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/v1/parcels - agent views all parcels for status management
async function getAllParcels(req, res, next) {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate("originHubId", "name city")
      .populate("customerId", "name email");

    return res.status(200).json({
      success: true,
      parcels
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/v1/parcels/:id/cancel - owner cancels a booked parcel
async function cancelParcel(req, res, next) {
  try {
    const parcel = await findParcel(req.params.id);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: "Parcel not found"
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: you can only cancel your own parcels"
      });
    }

    if (parcel.status !== "booked") {
      return res.status(400).json({
        success: false,
        message: "Only parcels with status 'booked' can be cancelled"
      });
    }

    parcel.status = "cancelled";
    await parcel.save();

    return res.status(200).json({
      success: true,
      parcel
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/v1/parcels/:id/status - agent advances parcel status one step forward
async function updateParcelStatus(req, res, next) {
  try {
    const { status } = req.body;
    const parcel = await findParcel(req.params.id);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: "Parcel not found"
      });
    }

    const currentIndex = FLOW.indexOf(parcel.status);
    const newIndex = FLOW.indexOf(status);

    if (currentIndex === -1 || newIndex === -1 || newIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${parcel.status}' to '${status}'. Allowed forward flow: ${FLOW.join(" -> ")}`
      });
    }

    parcel.status = status;
    await parcel.save();

    return res.status(200).json({
      success: true,
      parcel
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  bookParcel,
  getMyParcels,
  getAllParcels,
  cancelParcel,
  updateParcelStatus
};
