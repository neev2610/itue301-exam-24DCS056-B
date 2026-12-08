const mongoose = require("mongoose");

const parcelSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: [true, "Customer ID is required"]
    },
    originHubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hub",
      required: [true, "Origin Hub ID is required"]
    },
    destinationCity: {
      type: String,
      required: [true, "Destination city is required"],
      trim: true
    },
    weightKg: {
      type: Number,
      required: [true, "Weight is required"],
      min: [0.1, "Weight must be at least 0.1 kg"],
      max: [30, "Weight cannot exceed 30 kg"]
    },
    serviceType: {
      type: String,
      enum: ["standard", "express"],
      default: "standard"
    },
    charge: {
      type: Number,
      min: [0, "Charge cannot be negative"]
    },
    status: {
      type: String,
      enum: ["booked", "in-transit", "out-for-delivery", "delivered", "cancelled"],
      default: "booked"
    }
  },
  { timestamps: true }
);

// Compound index to optimize "my parcels" queries sorted by newest first
parcelSchema.index({ customerId: 1, createdAt: -1 });

module.exports = mongoose.model("Parcel", parcelSchema);
