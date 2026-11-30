import { NavLink, useLocation } from 'react-router-dom';
import { confirmTeamNav } from '../../utils/teamNavGuard';
import { useAuth } from '../../../auth/hooks/useAuth';
import { getAccessiblePages } from '../../../../config/sections';
import './TeamTabs.css';

export default function TeamTabs() {
  const location = useLocation();
  const { user, role } = useAuth();
  const visibleTabs = getAccessiblePages('team', user || role);

  // If only one page is accessible, hide the tab bar so it renders as a normal single page
  if (visibleTabs.length <= 1) {
    return null;
  }

  return (
    <nav className="team-tabs" aria-label="Team section tabs">
      <div className="team-tabs__list" role="tablist">
        {visibleTabs.map((tab) => {
          const isMembers = tab.path === '/team';
          const active = isMembers
            ? location.pathname === '/team' || location.pathname.startsWith('/team/members')
            : location.pathname.startsWith(tab.path);

          return (
            <NavLink
              key={tab.key || tab.id}
              to={tab.path}
              className={`team-tabs__link ${active ? 'team-tabs__link--active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={(e) => {
                // Let the active page (e.g. Invite's unsaved-changes guard)
                // veto in-app navigation.
                if (!confirmTeamNav()) {
                  e.preventDefault();
                }
              }}
            >
              {tab.label}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
