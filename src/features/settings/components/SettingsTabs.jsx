import { NavLink } from 'react-router-dom';
import { useAuth } from '../../auth/hooks/useAuth';
import { getAccessiblePages } from '../../../config/sections';
import './SettingsTabs.css';

export default function SettingsTabs({ onTabClick }) {
  const { user, role } = useAuth();
  const visibleTabs = getAccessiblePages('settings', user || role);

  // If only one page is accessible, hide the tab bar
  if (visibleTabs.length <= 1) {
    return null;
  }

  return (
    <nav className="settings-tabs" aria-label="Settings navigation">
      <ul className="settings-tabs__list">
        {visibleTabs.map((tab) => (
          <li key={tab.key || tab.id} className="settings-tabs__item">
            <NavLink
              to={tab.path}
              className={({ isActive }) =>
                `settings-tabs__link ${isActive ? 'settings-tabs__link--active' : ''}`
              }
              onClick={(e) => {
                if (onTabClick) {
                  const allowed = onTabClick(tab.path);
                  if (allowed === false) {
                    e.preventDefault();
                  }
                }
              }}
            >
              {tab.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
