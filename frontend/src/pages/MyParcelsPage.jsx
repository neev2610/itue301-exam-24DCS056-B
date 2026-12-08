import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ParcelCard from "../components/ParcelCard";

const API = import.meta.env.VITE_API_URL;

const FILTER_OPTIONS = [
  "All",
  "booked",
  "in-transit",
  "out-for-delivery",
  "delivered",
  "cancelled"
];

function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    const fetchParcels = async () => {
      setLoading(true);
      setError("");

      try {
        const res = await fetch(`${API}/parcels/my`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (res.status === 401) {
          logout();
          navigate("/");
          return;
        }

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || "Failed to load parcels");
        }

        setParcels(data.parcels || []);
      } catch {
        setError("Unable to load your parcels. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchParcels();
  }, [token, logout, navigate]);

  // ParcelCard passes trackingId; map to _id so the PATCH URL targets the document ID
  const handleCancel = async (trackingId) => {
    const target = parcels.find((p) => p.trackingId === trackingId);
    const parcelId = target ? target._id : trackingId;

    try {
      const res = await fetch(`${API}/parcels/${parcelId}/cancel`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (res.status === 401) {
        logout();
        navigate("/");
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Could not cancel parcel");
      }

      // Update only the cancelled parcel in state without re-fetching
      setParcels((prev) =>
        prev.map((p) => (p._id === data.parcel._id ? data.parcel : p))
      );
    } catch (err) {
      alert(err.message);
    }
  };

  // Client-side filtering on the already-fetched array (no extra network call)
  const visibleParcels =
    filter === "All"
      ? parcels
      : parcels.filter((parcel) => parcel.status === filter);

  return (
    <div>
      <div className="page-header">
        <h2>My Parcels</h2>

        <label className="filter-control">
          Filter by status:{" "}
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {FILTER_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading && <p>Loading your parcels…</p>}
      {!loading && error && <p className="error-msg">{error}</p>}

      {!loading && !error && visibleParcels.length === 0 && (
        <p>No parcels found for this filter.</p>
      )}

      <div className="parcel-grid">
        {visibleParcels.map((parcel) => (
          <ParcelCard
            key={parcel._id}
            trackingId={parcel.trackingId}
            destinationCity={parcel.destinationCity}
            weightKg={parcel.weightKg}
            serviceType={parcel.serviceType}
            status={parcel.status}
            charge={parcel.charge}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </div>
  );
}

export default MyParcelsPage;
