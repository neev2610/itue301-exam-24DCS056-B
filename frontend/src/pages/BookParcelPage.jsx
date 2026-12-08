import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API = import.meta.env.VITE_API_URL;

function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsError, setHubsError] = useState("");

  const [originHubId, setOriginHubId] = useState("");
  const [destinationCity, setDestinationCity] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [serviceType, setServiceType] = useState("standard");

  const [trackingId, setTrackingId] = useState("");
  const [error, setError] = useState("");

  // Load operational origin hubs from GET /api/v1/hubs
  useEffect(() => {
    const fetchHubs = async () => {
      try {
        const res = await fetch(`${API}/hubs`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Failed to load hubs");

        const operationalHubs = (data.hubs || []).filter((h) => h.isOperational);
        setHubs(operationalHubs);
        if (operationalHubs.length > 0) {
          setOriginHubId(operationalHubs[0]._id);
        }
      } catch (err) {
        setHubsError(err.message);
      }
    };

    fetchHubs();
  }, []);

  // Derived value computed during render (not separate state or useEffect)
  const numericWeight = Number(weightKg);
  const estimate =
    numericWeight > 0
      ? Math.round((50 + 20 * numericWeight) * (serviceType === "express" ? 1.5 : 1))
      : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setTrackingId("");

    try {
      const res = await fetch(`${API}/parcels`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          originHubId,
          destinationCity,
          weightKg: Number(weightKg),
          serviceType
        })
      });

      if (res.status === 401) {
        logout();
        navigate("/");
        return;
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Booking failed");

      setTrackingId(data.parcel.trackingId);
      setDestinationCity("");
      setWeightKg("");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="card form-card">
      <h2>Book Your Parcel</h2>

      {hubsError && <p className="error-msg">{hubsError}</p>}
      {error && <p className="error-msg">{error}</p>}

      <form onSubmit={handleSubmit} className="stack-form">
        <label>
          Origin Hub (Operational)
          <select
            value={originHubId}
            onChange={(e) => setOriginHubId(e.target.value)}
            required
          >
            <option value="" disabled>
              Select an operational hub
            </option>
            {hubs.map((hub) => (
              <option key={hub._id} value={hub._id}>
                {hub.name} — {hub.city} ({hub.pincode})
              </option>
            ))}
          </select>
        </label>

        <label>
          Destination City
          <input
            type="text"
            placeholder="e.g. Mumbai"
            value={destinationCity}
            onChange={(e) => setDestinationCity(e.target.value)}
            required
          />
        </label>

        <label>
          Weight (kg)
          <input
            type="number"
            placeholder="0.1 to 30"
            min="0.1"
            max="30"
            step="0.1"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            required
          />
        </label>

        <label>
          Service Type
          <select
            value={serviceType}
            onChange={(e) => setServiceType(e.target.value)}
          >
            <option value="standard">Standard</option>
            <option value="express">Express (1.5x)</option>
          </select>
        </label>

        <h3>Estimated charge: ₹{estimate}</h3>

        <button type="submit">Book Parcel</button>
      </form>

      {trackingId && (
        <div className="success-box">
          <strong>Parcel booked!</strong> Your Tracking ID: <code>{trackingId}</code>
        </div>
      )}
    </div>
  );
}

export default BookParcelPage;
