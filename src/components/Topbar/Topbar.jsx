import { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Icon from '../Icon/Icon';
import Avatar from '../Avatar/Avatar';
import NotificationsPanel from '../NotificationsPanel/NotificationsPanel';
import CreateTicketModal from '../../features/tickets/components/CreateTicketModal';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { useCan } from '../../hooks/useCan';
import { can } from '../../lib/accessControl';
import { useClickOutside } from '../../hooks/useClickOutside';
import searchService from '../../services/searchService';
import { getErrorMessage } from '../../utils/errorHandler';
import './Topbar.css';

export default function Topbar({
  title = 'Dashboard',
  isMobileOpen,
  onToggleMobile,
  notifications = [],
  unreadCount: passedUnreadCount,
  isNotificationsOpen,
  onToggleNotifications,
  onCloseNotifications,
  onMarkAllAsRead,
  onMarkAsRead,
  isNotificationsLoading = false,
  isNotificationsError = false,
  onRetryNotifications,
  isMarkingAllRead = false,
}) {
  const { user, isLoading: isAuthLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const hasCreatePermission = useCan('ticket_creation');
  const canCreate = !isAuthLoading && Boolean(user) && hasCreatePermission;
  const searchWrapperRef = useRef(null);
  const searchInputRef = useRef(null);
  const debounceTimerRef = useRef(null);
  const userMenuRef = useRef(null);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isCreateTicketOpen, setIsCreateTicketOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const canAccessTickets = can(user, 'tickets');
  const canAccessKb = can(user, 'knowledge_base');

  const {
    data: searchData,
    isFetching: isSearching,
    isError: isSearchError,
    error: searchError,
  } = useQuery({
    queryKey: ['global-search', debouncedQuery, user?.id, user?.role],
    queryFn: ({ signal }) => searchService.globalSearch(debouncedQuery, { signal }),
    enabled: debouncedQuery.length > 0,
    staleTime: 30 * 1000,
    retry: false,
  });

  const ticketResults = useMemo(() => {
    const allowed = searchData?.permissions?.can_view_tickets ?? canAccessTickets;
    if (!allowed) return [];
    return (searchData?.groups?.tickets || []).map((t) => ({
      key: `ticket-${t.id}`,
      group: 'tickets',
      title: `${t.display_id || `TCK-${t.id}`} · ${t.title}`,
      subtitle: [t.status, t.priority, t.customer_name].filter(Boolean).join(' · '),
      to: `/tickets/${t.id}`,
    }));
  }, [searchData, canAccessTickets]);

  const kbResults = useMemo(() => {
    const allowed = searchData?.permissions?.can_view_kb ?? canAccessKb;
    if (!allowed) return [];
    return (searchData?.groups?.kb_articles || []).map((a) => ({
      key: `kb-${a.id}`,
      group: 'kb_articles',
      title: `${a.article_id ? `${a.article_id} · ` : ''}${a.title}`,
      subtitle: [a.category, a.status].filter(Boolean).join(' · '),
      to: `/knowledge-base/articles/${a.article_id || a.id}`,
    }));
  }, [searchData, canAccessKb]);

  const flatResults = useMemo(
    () => [...ticketResults, ...kbResults],
    [ticketResults, kbResults],
  );

  const unreadCount =
    typeof passedUnreadCount === 'number'
      ? passedUnreadCount
      : notifications.filter((n) => n.unread || !n.is_read).length;

  // ⌘K on Apple devices, Ctrl+K on Windows/Linux
  const searchShortcutLabel = /Mac|iPhone|iPad/i.test(navigator.userAgent)
    ? '⌘K'
    : 'Ctrl K';

  useClickOutside(userMenuRef, () => setIsUserMenuOpen(false));
  useClickOutside(searchWrapperRef, () => {
    setIsSearchOpen(false);
    setActiveIndex(-1);
  });

  useEffect(() => () => clearTimeout(debounceTimerRef.current), []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      // ⌘K on Mac or Ctrl+K on Windows/Linux
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (searchInputRef.current) {
          searchInputRef.current.focus();
          searchInputRef.current.select();
          if (searchQuery.trim()) {
            setIsSearchOpen(true);
          }
        }
      }
      if (e.key === 'Escape') {
        if (isUserMenuOpen) setIsUserMenuOpen(false);
        if (isSearchOpen) {
          setIsSearchOpen(false);
          setActiveIndex(-1);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isUserMenuOpen, isSearchOpen, searchQuery]);

  const handleSearchChange = (e) => {
    const nextValue = e.target.value;
    setSearchQuery(nextValue);
    setActiveIndex(-1);

    clearTimeout(debounceTimerRef.current);
    const trimmed = nextValue.trim();
    if (!trimmed) {
      setDebouncedQuery('');
      setIsSearchOpen(false);
      return;
    }

    setIsSearchOpen(true);
    debounceTimerRef.current = setTimeout(() => {
      setDebouncedQuery(trimmed);
    }, 250);
  };

  const handleSelectResult = (item) => {
    if (!item?.to) return;
    setIsSearchOpen(false);
    setActiveIndex(-1);
    navigate(item.to);
  };

  const handleSearchInputKeyDown = (e) => {
    if (!isSearchOpen || flatResults.length === 0) {
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
        searchInputRef.current?.blur();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? flatResults.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && flatResults[activeIndex]) {
      e.preventDefault();
      handleSelectResult(flatResults[activeIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsSearchOpen(false);
      setActiveIndex(-1);
    }
  };

  const displayName = user?.name || 'Support Agent';
  const displayEmail = user?.email || 'agent@example.com';
  const displayRole = user?.role || 'AGENT';
  const displayInitials = user?.initials || 'SA';

  const handleSignOut = () => {
    setIsUserMenuOpen(false);
    if (isNotificationsOpen && onCloseNotifications) {
      onCloseNotifications();
    }
    signOut();
  };

  return (
    <header className="topbar">
      <div className="topbar__left">
        {/* Mobile Hamburger Menu Toggle */}
        <button
          type="button"
          className="topbar__menu-btn"
          onClick={onToggleMobile}
          aria-label={isMobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={isMobileOpen}
        >
          <Icon name={isMobileOpen ? 'x' : 'menu'} size={20} strokeWidth={2} />
        </button>

        <h1 className="topbar__title">{title}</h1>
      </div>

      {/* Centered Search Bar */}
      <div className="topbar__center" ref={searchWrapperRef}>
        <div className="topbar__search-box">
          <Icon name="search" size={16} className="topbar__search-icon" />
          <input
            ref={searchInputRef}
            type="text"
            className="topbar__search-input"
            placeholder="Search tickets, customers, articles..."
            aria-label="Search tickets, customers, articles"
            aria-expanded={isSearchOpen}
            aria-controls="topbar-search-results"
            value={searchQuery}
            onChange={handleSearchChange}
            onFocus={() => {
              if (searchQuery.trim()) setIsSearchOpen(true);
            }}
            onKeyDown={handleSearchInputKeyDown}
          />
          <kbd className="topbar__search-kbd">{searchShortcutLabel}</kbd>

          {isSearchOpen && searchQuery.trim() && (
            <div
              id="topbar-search-results"
              className="topbar__search-dropdown"
              role="listbox"
              aria-label="Search results"
            >
              {debouncedQuery !== searchQuery.trim() || isSearching ? (
                <div className="topbar__search-state">Searching...</div>
              ) : isSearchError ? (
                <div className="topbar__search-state topbar__search-state--error" role="alert">
                  {getErrorMessage(searchError) || 'Search failed. Please try again.'}
                </div>
              ) : flatResults.length === 0 ? (
                <div className="topbar__search-state">
                  No matching results for &ldquo;{debouncedQuery}&rdquo;.
                </div>
              ) : (
                <>
                  {(searchData?.permissions?.can_view_tickets ?? canAccessTickets) &&
                    ticketResults.length > 0 && (
                      <div className="topbar__search-group">
                        <div className="topbar__search-group-label">Tickets</div>
                        {ticketResults.map((item) => {
                          const idx = flatResults.findIndex((r) => r.key === item.key);
                          const isActive = idx === activeIndex;
                          return (
                            <button
                              key={item.key}
                              type="button"
                              role="option"
                              aria-selected={isActive}
                              className={`topbar__search-item ${isActive ? 'topbar__search-item--active' : ''}`}
                              onClick={() => handleSelectResult(item)}
                              onMouseEnter={() => setActiveIndex(idx)}
                            >
                              <span className="topbar__search-item-title">{item.title}</span>
                              {item.subtitle && (
                                <span className="topbar__search-item-sub">{item.subtitle}</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                  {(searchData?.permissions?.can_view_kb ?? canAccessKb) &&
                    kbResults.length > 0 && (
                      <div className="topbar__search-group">
                        <div className="topbar__search-group-label">Knowledge Base</div>
                        {kbResults.map((item) => {
                          const idx = flatResults.findIndex((r) => r.key === item.key);
                          const isActive = idx === activeIndex;
                          return (
                            <button
                              key={item.key}
                              type="button"
                              role="option"
                              aria-selected={isActive}
                              className={`topbar__search-item ${isActive ? 'topbar__search-item--active' : ''}`}
                              onClick={() => handleSelectResult(item)}
                              onMouseEnter={() => setActiveIndex(idx)}
                            >
                              <span className="topbar__search-item-title">{item.title}</span>
                              {item.subtitle && (
                                <span className="topbar__search-item-sub">{item.subtitle}</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Controls */}
      <div className="topbar__right">
        {isAuthLoading ? (
          <span className="topbar__btn-new-ticket-skeleton" aria-hidden="true" />
        ) : canCreate ? (
          <button
            type="button"
            className="topbar__btn-new-ticket"
            onClick={() => setIsCreateTicketOpen(true)}
            aria-label="Create new ticket"
          >
            <span className="topbar__btn-new-ticket-label">New ticket</span>
          </button>
        ) : null}

        {/* Notifications Trigger & Dropdown */}
        <div className="topbar__notif-wrapper">
          <button
            type="button"
            className={`topbar__btn-bell ${
              isNotificationsOpen ? 'topbar__btn-bell--active' : ''
            }`}
            onClick={onToggleNotifications}
            aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
            aria-expanded={isNotificationsOpen}
            aria-haspopup="dialog"
          >
            <Icon name="bell" size={18} strokeWidth={1.75} />
            {unreadCount > 0 && (
              <span className="topbar__notif-badge" aria-hidden="true" />
            )}
          </button>

          <NotificationsPanel
            isOpen={isNotificationsOpen}
            onClose={onCloseNotifications}
            notifications={notifications}
            unreadCount={unreadCount}
            onMarkAllAsRead={onMarkAllAsRead}
            onMarkAsRead={onMarkAsRead}
            isLoading={isNotificationsLoading}
            isError={isNotificationsError}
            onRetry={onRetryNotifications}
            isMarkingAllRead={isMarkingAllRead}
          />
        </div>

        {/* User Profile Chip & Menu */}
        <div className="topbar__user-wrapper" ref={userMenuRef}>
          <div
            className="topbar__user-chip"
            tabIndex={0}
            role="button"
            aria-haspopup="menu"
            aria-expanded={isUserMenuOpen}
            aria-label={`User profile for ${displayName}`}
            onClick={() => setIsUserMenuOpen((prev) => !prev)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsUserMenuOpen((prev) => !prev);
              }
            }}
          >
            <Avatar src={user?.avatar_url} initials={displayInitials} size="sm" />
            <Icon name="chevron-down" size={14} className="topbar__chevron" />
          </div>

          {/* User Dropdown Menu */}
          {isUserMenuOpen && (
            <div className="topbar__user-menu" role="menu" aria-label="User account actions">
              <div className="topbar__user-menu-header">
                <span className="topbar__user-menu-name">{displayName}</span>
                <span className="topbar__user-menu-email">{displayEmail}</span>
                <span className="topbar__user-menu-role">{displayRole}</span>
              </div>
              <button
                type="button"
                role="menuitem"
                className="topbar__user-menu-item"
                onClick={handleSignOut}
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>

      {/* New Ticket Dialog */}
      {canCreate && isCreateTicketOpen && (
        <CreateTicketModal
          isOpen={isCreateTicketOpen}
          onClose={() => setIsCreateTicketOpen(false)}
        />
      )}
    </header>
  );
}
