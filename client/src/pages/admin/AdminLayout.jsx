import { Link, NavLink, Outlet } from 'react-router-dom';
import './AdminLayout.css';

const navItems = [
  { to: '/admin', icon: '📊', label: 'Dashboard', end: true },
  { to: '/admin/products', icon: '📦', label: 'Products' },
  { to: '/admin/orders', icon: '🧾', label: 'Orders' },
  { to: '/admin/customers', icon: '👥', label: 'Customers' },
  { to: '/admin/admins', icon: '🛡', label: 'Admins' },
  { to: '/admin/settings', icon: '⚙️', label: 'Settings' },
];

const AdminLayout = ({ title, description, children }) => (
  <div className="admin-shell">
    <aside className="admin-sidebar">
      <div className="admin-brand">ZARA ADMIN</div>
      <Link to="/" className="admin-sidebar-home">
        Go to Main
      </Link>
      <nav className="admin-nav">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              isActive ? 'admin-nav-link admin-nav-link-active' : 'admin-nav-link'
            }
          >
            <span className="admin-nav-icon" aria-hidden="true">
              {item.icon}
            </span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <button type="button" className="admin-logout-button">
        Logout
      </button>
    </aside>

    <main className="admin-main">
      <header className="admin-header">
        <div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
      </header>
      <div className="admin-content">{children || <Outlet />}</div>
    </main>
  </div>
);

export default AdminLayout;

