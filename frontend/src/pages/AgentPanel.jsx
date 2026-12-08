import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API = import.meta.env.VITE_API_URL;
const FLOW = ["booked", "in-transit", "out-for-delivery", "delivered"];

function AgentPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (role !== "agent") return;

    const loadAgentData = async () => {
      try {
        const [hubRes, parcelRes] = await Promise.all([
          fetch(`${API}/hubs`),
          fetch(`${API}/parcels`, {
            headers: { Authorization: `Bearer ${token}` }
          })
        ]);

        if (parcelRes.status === 401) {
          logout();
          navigate("/");
          return;
        }

        const hubData = await hubRes.json();
        const parcelData = await parcelRes.json();

        if (hubRes.ok) setHubs(hubData.hubs || []);
        if (parcelRes.ok) setParcels(parcelData.parcels || []);
      } catch (err) {
        setMessage(err.message);
      }
    };

    loadAgentData();
  }, [token, role, logout, navigate]);

  if (role !== "agent") {
    return <Navigate to="/my-parcels" />;
  }

  const handleToggleHub = async (hubId) => {
    setMessage("");
    try {
      const res = await fetch(`${API}/hubs/${hubId}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to update hub");

      setHubs((prev) => prev.map((h) => (h._id === data.hub._id ? data.hub : h)));
      setMessage(`Updated ${data.hub.name} operational status.`);
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleAdvanceStatus = async (parcel) => {
    const idx = FLOW.indexOf(parcel.status);
    if (idx === -1 || idx >= FLOW.length - 1) return;

    const nextStatus = FLOW[idx + 1];
    setMessage("");

    try {
      const res = await fetch(`${API}/parcels/${parcel._id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to update parcel");

      setParcels((prev) =>
        prev.map((p) => (p._id === data.parcel._id ? data.parcel : p))
      );
      setMessage(`Moved ${data.parcel.trackingId} to ${data.parcel.status}.`);
    } catch (err) {
      setMessage(err.message);
    }
  };

  return (
    <div>
      <h2>Agent Operations Panel</h2>
      {message && <p className="success-box">{message}</p>}

      <section className="card">
        <h3>Hub Operational Controls</h3>
        <div className="agent-list">
          {hubs.map((hub) => (
            <div key={hub._id} className="agent-row">
              <span>
                <strong>{hub.name}</strong> ({hub.city}) —{" "}
                {hub.isOperational ? "Operational" : "Offline"}
              </span>
              <button type="button" onClick={() => handleToggleHub(hub._id)}>
                {hub.isOperational ? "Set Offline" : "Set Operational"}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h3>Parcel Status Updates</h3>
        {parcels.length === 0 ? (
          <p>No parcels available for status updates yet.</p>
        ) : (
          <div className="agent-list">
            {parcels.map((parcel) => {
              const currentIdx = FLOW.indexOf(parcel.status);
              const nextStatus =
                currentIdx !== -1 && currentIdx < FLOW.length - 1
                  ? FLOW[currentIdx + 1]
                  : null;

              return (
                <div key={parcel._id} className="agent-row">
                  <span>
                    <strong>{parcel.trackingId}</strong> → {parcel.destinationCity} |{" "}
                    Status: <strong>{parcel.status}</strong>
                  </span>
                  {nextStatus ? (
                    <button
                      type="button"
                      onClick={() => handleAdvanceStatus(parcel)}
                    >
                      Mark {nextStatus}
                    </button>
                  ) : (
                    <span>No further transitions</span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default AgentPanel;
