import {
  Compass,
  Flame,
  GitCompareArrows,
  Layers,
  Settings,
  Sparkles,
} from 'lucide-react';
import type { NavTab } from '../types/package';
import type { RuntimeInfo } from '../services/platform';
import MuonLogo from './MuonLogo';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  savedCount: number;
  compareCount: number;
  customCount: number;
  runtimeInfo: RuntimeInfo;
  onOpenSettings: () => void;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  shortLabel: string;
  icon: typeof Compass;
}> = [
  { id: 'explore', label: 'Explore', shortLabel: 'Explore', icon: Compass },
  { id: 'trending', label: 'Trending', shortLabel: 'Trending', icon: Flame },
  { id: 'popular', label: 'Popular', shortLabel: 'Popular', icon: Sparkles },
  { id: 'stacks', label: 'Saved & Stacks', shortLabel: 'Stacks', icon: Layers },
  {
    id: 'compare',
    label: 'Compare',
    shortLabel: 'Compare',
    icon: GitCompareArrows,
  },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  savedCount,
  compareCount,
  customCount,
  runtimeInfo,
  onOpenSettings,
}: SidebarProps) {
  const getBadge = (id: NavTab): number | null => {
    if (id === 'stacks' && savedCount > 0) return savedCount;
    if (id === 'compare' && compareCount > 0) return compareCount;
    return null;
  };

  return (
    <>
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="brand-lockup">
          <div className="brand-mark">
            <MuonLogo size={19} />
          </div>
          <div className="brand-meta">
            <span className="brand-title">Muon</span>
            <span className="brand-subtitle">Package Studio</span>
          </div>
        </div>

        <nav className="nav-section" aria-label="Discovery views">
          <div className="nav-section-label">Discover</div>
          {NAV_ITEMS.slice(0, 3).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                id={`nav-${item.id}`}
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => onSelectTab(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <nav className="nav-section" aria-label="Workspace views">
          <div className="nav-section-label">Workspace</div>
          {NAV_ITEMS.slice(3).map((item) => {
            const Icon = item.icon;
            const badge = getBadge(item.id);
            return (
              <button
                key={item.id}
                type="button"
                id={`nav-${item.id}`}
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => onSelectTab(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {badge !== null && <span className="nav-badge">{badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {customCount > 0 && (
            <div className="runtime-pill">
              <span>Custom libs</span>
              <code>{customCount}</code>
            </div>
          )}
          <button
            type="button"
            id="sidebar-settings-btn"
            className="nav-item"
            onClick={onOpenSettings}
          >
            <Settings size={17} />
            <span>Preferences</span>
          </button>
          <div className="runtime-pill">
            <span>{runtimeInfo.runtime === 'electron' ? 'Desktop' : runtimeInfo.runtime === 'capacitor' ? 'Android' : 'Web Studio'}</span>
            <code>v{runtimeInfo.version}</code>
          </div>
        </div>
      </aside>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const badge = getBadge(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-btn ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => onSelectTab(item.id)}
            >
              <Icon size={19} />
              <span>{item.shortLabel}</span>
              {badge !== null && <span className="mobile-nav-dot">{badge}</span>}
            </button>
          );
        })}
      </nav>
    </>
  );
}
