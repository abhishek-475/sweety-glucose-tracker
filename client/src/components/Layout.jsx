import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <>
      <div className="header">
        <div>
          <h1>Sweety</h1>
          <span>Hello, {user.name}</span>
        </div>
        <button className="secondary" onClick={logout}>
          Log out
        </button>
      </div>

      <nav className="nav">
        <NavLink to="/" end>
          Readings
        </NavLink>
        <NavLink to="/reports">Reports</NavLink>
      </nav>

      <Outlet />
    </>
  );
}