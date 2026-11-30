import { useAuth } from '../../auth/hooks/useAuth';
import { getAccessiblePages } from '../../../config/sections';
import './TicketTabs.css';

export default function TicketTabs({
  activeTab = 'all',
  counts = { all: 0, mine: 0, unassigned: 0 },
  onTabChange,
}) {
  const { user, role } = useAuth();
  const accessiblePages = getAccessiblePages('tickets', user || role);

  // If only one page/tab is accessible (e.g. 'mine' for AGENT or CUSTOMER),
  // hide the tab bar completely so the page renders as a normal single page.
  if (accessiblePages.length <= 1) {
    return null;
  }

  return (
    <nav className="ticket-tabs" aria-label="Ticket views">
      <div className="ticket-tabs__list" role="tablist">
        {accessiblePages.map((page) => {
          const tabId = page.tab || page.key;
          const isActive = activeTab === tabId;
          const count = counts[tabId];

          return (
            <button
              key={tabId}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`ticket-tabs__item ${isActive ? 'ticket-tabs__item--active' : ''}`}
              onClick={() => onTabChange(tabId)}
            >
              <span className="ticket-tabs__label">{page.label}</span>
              {typeof count === 'number' && (
                <span className={`ticket-tabs__count ${isActive ? 'ticket-tabs__count--active' : ''}`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
