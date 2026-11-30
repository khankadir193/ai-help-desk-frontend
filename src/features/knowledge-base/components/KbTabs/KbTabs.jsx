import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../../auth/hooks/useAuth';
import { getAccessiblePages } from '../../../../config/sections';
import './KbTabs.css';

export default function KbTabs() {
  const location = useLocation();
  const { user, role } = useAuth();
  const visibleTabs = getAccessiblePages('knowledge-base', user || role);

  // If only one page is accessible, hide the tab bar so it renders as a normal single page
  if (visibleTabs.length <= 1) {
    return null;
  }

  return (
    <nav className="kb-tabs" aria-label="Knowledge Base navigation">
      <ul className="kb-tabs__list" role="tablist">
        {visibleTabs.map((tab) => {
          // Exact matching for /knowledge-base, prefix for subpaths
          const isOverview = tab.path === '/knowledge-base';
          const isActive = isOverview
            ? location.pathname === '/knowledge-base' || location.pathname === '/knowledge-base/'
            : location.pathname.startsWith(tab.path);

          return (
            <li key={tab.key || tab.id} className="kb-tabs__item" role="presentation">
              <NavLink
                to={tab.path}
                role="tab"
                aria-selected={isActive}
                className={`kb-tabs__link ${isActive ? 'kb-tabs__link--active' : ''}`}
              >
                {tab.label}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
