import { Link } from "react-router-dom";

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  );
}

export function AuthorsPage() {
  return (
    <div className="authors-page-redesign list-view">
      <section className="metric-cards-grid">
        <article className="metric-card">
          <span className="metric-card-value">0</span>
          <span className="metric-card-label">Tracked</span>
        </article>
        <article className="metric-card accent-blue">
          <span className="metric-card-value">0</span>
          <span className="metric-card-label">Active</span>
        </article>
        <article className="metric-card accent-yellow">
          <span className="metric-card-value">Online</span>
          <span className="metric-card-label">Status</span>
        </article>
        <article className="metric-card accent-red">
          <span className="metric-card-value">0</span>
          <span className="metric-card-label">Errors</span>
        </article>
      </section>

      <section className="feature-panel grid-bg">
        <div className="feature-panel-header">
          <div className="feature-panel-title">
            <h2>Authors</h2>
            <p>Follow YouTube channels and auto-download new uploads.</p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="primary-button">
              <PlusIcon />
              Follow Author
            </button>
          </div>
        </div>

        <div className="collection-list">
          <div className="empty-state">
            <p className="empty-state-title">No authors followed yet</p>
            <p className="empty-state-desc">Follow your favorite creators to stay updated with their latest content.</p>
          </div>
        </div>
      </section>

      <section className="feature-panel grid-bg" style={{ marginTop: '32px' }}>
        <div className="feature-panel-header">
          <div className="feature-panel-title">
            <h2>Recommended</h2>
            <p>Based on your local library and playlists.</p>
          </div>
        </div>
        
        <div className="collection-list">
          <div className="collection-row">
            <div className="collection-row-left">
              <div className="collection-row-icon purple-soft">
                <UserIcon />
              </div>
              <div className="collection-row-info">
                <div className="collection-row-title">YouTube Creators</div>
                <div className="collection-row-meta">Official YouTube channel for updates and tutorials.</div>
              </div>
            </div>
            <button className="secondary-button">Follow</button>
          </div>
        </div>
      </section>
    </div>
  );
}
