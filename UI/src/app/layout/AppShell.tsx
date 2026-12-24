import { BarChart3, LogOut } from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router";
import { useAuth } from "../../features/auth";
import { cn } from "../../shared/lib/cn";
import { Button, ErrorBoundary } from "../../shared/ui";
import styles from "./AppShell.module.css";

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async (): Promise<void> => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className={styles.shell}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.left}>
            <Link to="/discoveries" className={styles.brand}>
              <span className={styles.logoBox} aria-hidden="true">
                <BarChart3 size={18} />
              </span>
              <span>Dairy Pulse</span>
            </Link>

            <nav className={styles.nav} aria-label="Primary navigation">
              <NavLink
                to="/discoveries"
                end
                className={({ isActive }) => cn(styles.navLink, isActive && styles.navLinkActive)}
              >
                Discoveries
              </NavLink>
              <NavLink
                to="/discoveries/new"
                className={({ isActive }) => cn(styles.navLink, isActive && styles.navLinkActive)}
              >
                New Discovery
              </NavLink>
              <NavLink
                to="/admin"
                className={({ isActive }) => cn(styles.navLink, isActive && styles.navLinkActive)}
              >
                Admin
              </NavLink>
            </nav>
          </div>

          <div className={styles.right}>
            {user && (
              <div className={styles.userMeta}>
                <span className={styles.userName}>{user.displayName}</span>
                <span className={styles.userRole}>{user.role}</span>
              </div>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void handleLogout()}
              leftIcon={<LogOut size={15} aria-hidden="true" />}
            >
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main id="main-content" className={styles.main} tabIndex={-1}>
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  );
}
