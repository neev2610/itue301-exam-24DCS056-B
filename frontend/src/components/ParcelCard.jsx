import React from "react";

const STATUS_COLORS = {
  booked: "blue",
  "in-transit": "orange",
  "out-for-delivery": "purple",
  delivered: "green",
  cancelled: "grey"
};

// Purely presentational card: receives parcel data and onCancel callback via props
function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel
}) {
  return (
    <div className="parcel-card">
      <div className="parcel-card-header">
        <h3>{trackingId}</h3>
        <div className="parcel-badges">
          {serviceType === "express" && (
            <span className="express-tag">EXPRESS</span>
          )}
          <span
            className="status-pill"
            style={{
              backgroundColor: STATUS_COLORS[status] || "grey",
              color: "white",
              padding: "4px 12px",
              borderRadius: "15px",
              fontSize: "0.85rem",
              fontWeight: 600
            }}
          >
            {status}
          </span>
        </div>
      </div>

      <p><strong>Destination:</strong> {destinationCity}</p>
      <p><strong>Weight:</strong> {weightKg} kg</p>
      <p><strong>Service:</strong> {serviceType}</p>
      <p><strong>Charge:</strong> ₹{charge}</p>

      {status === "booked" && (
        <button
          type="button"
          className="btn-danger"
          onClick={() => onCancel(trackingId)}
        >
          Cancel
        </button>
      )}
    </div>
  );
}

export default ParcelCard;
