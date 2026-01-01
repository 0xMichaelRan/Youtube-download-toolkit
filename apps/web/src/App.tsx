import { ReactNode, useEffect, useState } from "react";
import { NavLink, Route, Routes } from "react-router-dom";

import { fetchHealth } from "./api/client";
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

function OverviewIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3.5" y="4" width="7" height="7" rx="2" />
      <rect x="13.5" y="4" width="7" height="4.5" rx="2" />
      <rect x="13.5" y="11.5" width="7" height="8.5" rx="2" />
      <rect x="3.5" y="14" width="7" height="6" rx="2" />
    </svg>
  );
}

function PlaylistIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M6 7.5h12" strokeLinecap="round" />
      <path d="M6 12h8" strokeLinecap="round" />
      <path d="M6 16.5h8" strokeLinecap="round" />
      <path d="M17 10.5v7.25a1.25 1.25 0 0 1-1.85 1.1l-1.3-.72a1.25 1.25 0 0 1-.65-1.1V10.5" />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7Z" />
      <path
        d="M19.4 15a1 1 0 0 0 .2 1.1l.1.1a2 2 0 0 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.1-.2a1 1 0 0 0-.6.9V20a2 2 0 0 1-4 0v-.2a1 1 0 0 0-.6-.9a1 1 0 0 0-1.1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1 1 0 0 0 .2-1.1a1 1 0 0 0-.9-.6H4a2 2 0 0 1 0-4h.2a1 1 0 0 0 .9-.6a1 1 0 0 0-.2-1.1l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 1.1.2a1 1 0 0 0 .6-.9V4a2 2 0 0 1 4 0v.2a1 1 0 0 0 .6.9a1 1 0 0 0 1.1-.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1 1 0 0 0-.2 1.1a1 1 0 0 0 .9.6h.2a2 2 0 0 1 0 4h-.2a1 1 0 0 0-.9.6Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronDoubleIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      {collapsed ? (
        <>
          <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M5 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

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
    icon: <OverviewIcon />, // Will replace with UserIcon later
  },
  {
    to: "/queue",
    label: "Queue",
    shortLabel: "Jobs",
    description: "Active downloads",
    icon: <RefreshIcon isSpinning={false} />, // Will replace with QueueIcon later
  },
  {
    to: "/settings",
    label: "Settings",
    shortLabel: "Setup",
    description: "System config",
    icon: <SettingsIcon />,
  },
];

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"></circle>
      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
    </svg>
  );
}

function RefreshIcon({ isSpinning }: { isSpinning?: boolean }) {
  return (
    <svg 
      className={isSpinning ? "spin" : ""} 
      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  );
}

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
              <div className="collection-row-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                <PlaylistIcon />
              </div>
              <div className="collection-row-info">
                <div className="collection-row-title">Explore Playlists</div>
                <div className="collection-row-meta">Sync your favorite YouTube collections to local storage.</div>
              </div>
            </div>
            <NavLink to="/playlists" className="secondary-button" style={{ minHeight: '32px', padding: '0 12px', display: 'flex', alignItems: 'center', fontSize: '0.85rem' }}>Show me how</NavLink>
          </div>
          <div className="collection-row">
            <div className="collection-row-left">
              <div className="collection-row-icon" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                <OverviewIcon />
              </div>
              <div className="collection-row-info">
                <div className="collection-row-title">Follow Authors</div>
                <div className="collection-row-meta">Stay updated with new videos from your favorite creators.</div>
              </div>
            </div>
            <NavLink to="/authors" className="secondary-button" style={{ minHeight: '32px', padding: '0 12px', display: 'flex', alignItems: 'center', fontSize: '0.85rem' }}>Show me how</NavLink>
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
      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--muted)', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px dashed var(--panel-border)' }}>
        This feature is currently under development.
      </div>
    </section>
  );
}

function TopBar() {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="brand-lockup" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="brand-logo" style={{ width: 32, height: 32, borderRadius: 8, fontSize: '0.8rem', background: 'var(--accent)', color: 'white', display: 'grid', placeItems: 'center', fontWeight: 700 }}>YD</div>
          <span style={{ fontWeight: 700, fontSize: '1.1rem', letterSpacing: '-0.02em', color: 'var(--ink)' }}>yt-down</span>
        </div>
        <div className="topbar-search">
          <SearchIcon />
          <input type="text" placeholder="Search videos, playlists..." />
        </div>
      </div>
      <div className="topbar-right">
        <button className="secondary-button" style={{ minHeight: '36px', padding: '0 12px', fontSize: '0.85rem' }}>Guides</button>
        <div className="avatar" style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--panel-border)', display: 'grid', placeItems: 'center', fontWeight: 600, fontSize: '0.8rem', color: 'var(--muted)' }}>YS</div>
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
