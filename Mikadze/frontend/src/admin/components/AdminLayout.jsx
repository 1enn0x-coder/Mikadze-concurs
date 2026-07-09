import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { clearAdminSession, getAdminUser } from "../adminAuth";

export default function AdminLayout() {
  const navigate = useNavigate();
  const admin = getAdminUser();

  const handleLogout = () => {
    clearAdminSession();
    navigate("/admin/login");
  };

  const linkClass = ({ isActive }) =>
    `nav-link rounded px-3 py-2 fw-medium ${
      isActive ? "bg-white text-dark" : "text-white"
    }`;

  return (
    <div className="min-vh-100">
      <div className="container-fluid">
        <div className="row min-vh-100">
          <aside
            className="col-12 col-md-3 col-lg-2 p-3"
            style={{ backgroundColor: "#000" }}
          >
            <h4 className="mb-4 text-white">Admin Panel</h4>

            <nav className="nav flex-column gap-2">
              <NavLink to="/admin" end className={linkClass}>
                Dashboard
              </NavLink>

              <NavLink to="/admin/products" className={linkClass}>
                Products
              </NavLink>

              <NavLink to="/admin/orders" className={linkClass}>
                Orders
              </NavLink>

              <NavLink to="/admin/content-pages" className={linkClass}>
                Content Pages
              </NavLink>

              <NavLink to="/admin/categories" className={linkClass}>
                Categories
              </NavLink>

              <NavLink to="/admin/collections" className={linkClass}>
                Collections
              </NavLink>

              <NavLink to="/admin/delivery-options" className={linkClass}>
                Delivery Options
              </NavLink>

              <NavLink to="/admin/store-settings" className={linkClass}>
                Store Settings
              </NavLink>
            </nav>
          </aside>

          <div className="col-12 col-md-9 col-lg-10 p-0 bg-white">
            <header className="d-flex justify-content-between align-items-center border-bottom bg-white px-4 py-3">
              <h5 className="mb-0 text-dark">Mikadze Admin</h5>

              <div className="d-flex align-items-center gap-3">
                <span className="small text-dark">
                  {admin?.email || "Admin"}
                </span>

                <button
                  type="button"
                  className="btn btn-dark btn-sm"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </div>
            </header>

            <main className="p-4 bg-white text-dark">
              <Outlet />
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}
