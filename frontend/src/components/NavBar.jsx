import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function NavBar() {
  const { customer, token, role, logout } = useAuth();

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <Link to="/">SwiftParcel</Link>
      </div>

      <div className="nav-links">
        {!token && <Link to="/">Login</Link>}
        {token && <Link to="/book">Book Parcel</Link>}
        {token && <Link to="/my-parcels">My Parcels</Link>}
        {token && role === "agent" && <Link to="/agent">Agent Panel</Link>}
      </div>

      {token && (
        <div className="nav-user">
          <span className="nav-role">
            {customer?.name || "User"} ({role})
          </span>
          <button type="button" onClick={logout} className="btn-secondary">
            Logout
          </button>
        </div>
      )}
    </nav>
  );
}

export default NavBar;
