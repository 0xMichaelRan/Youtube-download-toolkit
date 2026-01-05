import { ReactNode } from "react";
import { NavLink, Route, Routes } from "react-router-dom";

import {
  OverviewIcon,
  PlaylistIcon,
  SettingsIcon,
  RefreshIcon,
  SearchIcon,
  QueueIcon,
  UserIcon,
} from "./components/icons";
import { useAppHealth } from "./features/health/use-app-health";
import { PlaylistsPage } from "./features/playlists/playlists-page";
import { AuthorsPage } from "./features/authors/authors-page";

type NavItem = {
  to: string;
  label: string;
  shortLabel: string;
  description: string;
  icon: ReactNode;
};

const navItems: NavItem[] = [
  {
    to: "/",
    label: "Overview",
    shortLabel: "Home",
    description: "System dashboard",
    icon: <OverviewIcon />,
  },
  {
    to: "/playlists",
    label: "Playlists",
    shortLabel: "Lists",
    description: "Manage collections",
    icon: <PlaylistIcon />,
  },
  {
    to: "/authors",
    label: "Authors",
    shortLabel: "Users",
    description: "Follow channels",
    icon: <UserIcon />,
  },
  {
    to: "/queue",
    label: "Queue",
    shortLabel: "Jobs",
    description: "Active downloads",
    icon: <QueueIcon />,
  },
  {
    to: "/settings",
    label: "Settings",
    shortLabel: "Setup",
    description: "System config",
    icon: <SettingsIcon />,
  },
];

function HomePage() {
  const { data, isLoading, isError } = useAppHealth();

  return (
    <div className="home-dashboard">
      <section className="metric-cards-grid">
        <article className="metric-card">
          <span className="metric-card-value">{isLoading ? "..." : "Online"}</span>
          <span className="metric-card-label">System Status</span>
        </article>
        <article className="metric-card accent-blue">
          <span className="metric-card-value">{data?.environment ?? "..."}</span>
          <span className="metric-card-label">Environment</span>
        </article>
        <article className="metric-card accent-yellow">
          <span className="metric-card-value">0</span>
          <span className="metric-card-label">Active Jobs</span>
        </article>
        <article className="metric-card accent-red">
          <span className="metric-card-value">0</span>
          <span className="metric-card-label">Alerts</span>
        </article>
      </section>

      <section className="feature-panel grid-bg">
        <div className="feature-panel-header">
          <div className="feature-panel-title">
            <h2>Welcome to yt-down</h2>
            <p>Track playlists, detect new uploads, and manage local downloads from one UI.</p>
          </div>
          <button className="primary-button">Quick Guide</button>
        </div>

        <div className="collection-list">
          <div className="collection-row">
            <div className="collection-row-left">
              <div className="collection-row-icon accent-soft">
                <PlaylistIcon />
              </div>
              <div className="collection-row-info">
                <div className="collection-row-title">Explore Playlists</div>
                <div className="collection-row-meta">Sync your favorite YouTube collections to local storage.</div>
              </div>
            </div>
            <NavLink to="/playlists" className="secondary-button">Show me how</NavLink>
          </div>
          <div className="collection-row">
            <div className="collection-row-left">
              <div className="collection-row-icon blue-soft">
                <OverviewIcon />
              </div>
              <div className="collection-row-info">
                <div className="collection-row-title">Follow Authors</div>
                <div className="collection-row-meta">Stay updated with new videos from your favorite creators.</div>
              </div>
            </div>
            <NavLink to="/authors" className="secondary-button">Show me how</NavLink>
          </div>
        </div>
      </section>
    </div>
  );
}

function PlaceholderPage({ title, description }: { title: string; description: string }) {
  return (
    <section className="feature-panel grid-bg">
      <div className="feature-panel-header">
        <div className="feature-panel-title">
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      <div className="empty-state">
        This feature is currently under development.
      </div>
    </section>
  );
}

function TopBar() {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="brand-lockup">
          <div className="brand-logo">YD</div>
          <span className="brand-name">yt-down</span>
        </div>
        <div className="topbar-search">
          <SearchIcon />
          <input type="text" placeholder="Search videos, playlists..." />
        </div>
      </div>
      <div className="topbar-right">
        <button className="secondary-button">Guides</button>
        <div className="avatar">YS</div>
      </div>
    </header>
  );
}

function SubNavBar() {
  return (
    <nav className="subnavbar">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === "/"}
          className={({ isActive }) => `nav-tab ${isActive ? "active" : ""}`}
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

export function App() {
  return (
    <div className="app-shell redesigned">
      <TopBar />
      <SubNavBar />

      <main className="content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/playlists" element={<PlaylistsPage />} />
          <Route path="/playlists/:playlistId" element={<PlaylistsPage />} />
          <Route path="/authors" element={<AuthorsPage />} />
          <Route path="/queue" element={<PlaceholderPage title="Queue" description="View and manage active download jobs." />} />
          <Route
            path="/settings"
            element={
              <PlaceholderPage
                title="Settings"
                description="Configure MEDIA_ROOT, API keys, and operational defaults."
              />
            }
          />
        </Routes>
      </main>
    </div>
  );
}
