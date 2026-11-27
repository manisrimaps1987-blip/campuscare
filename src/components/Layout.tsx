import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  CheckCheck,
  ClipboardList,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  ShieldCheck,
  Star,
  User as UserIcon,
  Users,
  UserCog,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Link, useRouter, formatRelativeTime } from '../lib/router';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function WorkspaceLayout({
  title,
  breadcrumb,
  actions,
  children,
}: {
  title: string;
  breadcrumb: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const {
    user,
    notifications,
    unreadCount,
    toastQueue,
    dismissToast,
    markNotificationRead,
    markAllNotificationsRead,
    logout,
    isSocketConnected,
  } = useAuth();
  const { path, navigate } = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (!user) return null;

  const navItems: NavItem[] =
    user.role === 'admin'
      ? [
          { label: 'Admin Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
          { label: 'Complaints', to: '/admin/complaints', icon: ClipboardList },
          { label: 'Analytics & Heatmap', to: '/admin/analytics', icon: BarChart3 },
          { label: 'Students', to: '/admin/users', icon: Users },
          { label: 'Staff & Depts', to: '/admin/staff', icon: UserCog },
          { label: 'Feedback', to: '/admin/feedback', icon: Star },
          { label: 'Notifications', to: '/notifications', icon: Bell },
          { label: 'Profile', to: '/profile', icon: UserIcon },
        ]
      : user.role === 'staff'
      ? [
          { label: 'Staff Dashboard', to: '/staff/dashboard', icon: LayoutDashboard },
          { label: 'Assigned Tasks', to: '/staff/complaints', icon: ClipboardList },
          { label: 'Notifications', to: '/notifications', icon: Bell },
          { label: 'Profile', to: '/profile', icon: UserIcon },
        ]
      : [
          { label: 'Student Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
          { label: 'Submit Complaint', to: '/student/submit', icon: FilePlus2 },
          { label: 'My Complaints', to: '/student/complaints', icon: ClipboardList },
          { label: 'Notifications', to: '/notifications', icon: Bell },
          { label: 'Profile', to: '/profile', icon: UserIcon },
        ];

  const handleNotificationClick = async (
    notifId: string,
    complaintId?: string,
    isRead?: boolean
  ) => {
    if (!isRead) {
      await markNotificationRead(notifId);
    }
    setNotifOpen(false);
    if (complaintId) {
      navigate(`/complaints/${complaintId}`);
    } else {
      navigate('/notifications');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-slate-950 text-slate-100 flex flex-col shrink-0 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
          <Link to="/" className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <span className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              CampusCare
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-md"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              path === item.to ||
              (item.to !== '/' && path.startsWith(item.to) && item.to.length > 1);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.to === '/notifications' && unreadCount > 0 && (
                  <span className="font-mono tabular-nums text-xs px-1.5 py-0.5 rounded bg-blue-900 text-blue-100">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 space-y-3">
          {user.isDemo && (
            <div className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300">
              Demo Sandbox Account
            </div>
          )}
          <div className="flex items-center gap-3 px-1">
            <div className="w-9 h-9 rounded-lg bg-blue-800 text-white font-display font-semibold text-xs flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{user.name}</p>
              <p className="text-xs text-slate-400 truncate capitalize">
                {user.role}
                {user.department ? ` · ${user.department}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-900 border border-slate-800 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">{breadcrumb}</p>
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {actions}

            {/* Real-time connection indicator (authentic Socket.IO state) */}
            <div
              className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 pr-2 border-r border-slate-200"
              title={
                isSocketConnected
                  ? 'Real-time updates connected'
                  : 'Reconnecting real-time channel'
              }
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isSocketConnected ? 'bg-emerald-600' : 'bg-amber-500'
                }`}
              />
              <span>{isSocketConnected ? 'Live' : 'Syncing'}</span>
            </div>

            {/* Notification Bell + Dropdown */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-700 text-white text-[11px] font-mono tabular-nums font-semibold flex items-center justify-center">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Notifications</p>
                      <p className="text-xs text-slate-500">
                        {unreadCount} unread {unreadCount === 1 ? 'update' : 'updates'}
                      </p>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => void markAllNotificationsRead()}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Mark all read</span>
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        You are all caught up. Real-time updates will appear here.
                      </div>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <button
                          key={n._id}
                          type="button"
                          onClick={() =>
                            void handleNotificationClick(n._id, n.complaintId, n.isRead)
                          }
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors block ${
                            n.isRead ? 'bg-white' : 'bg-blue-50/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-900 truncate">
                              {n.title}
                            </p>
                            <span className="text-[11px] text-slate-400 shrink-0 font-mono">
                              {formatRelativeTime(n.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                            {n.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>

                  <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 text-center">
                    <Link
                      to="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                    >
                      View all notifications
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Real-time Toast Stack */}
      {toastQueue.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm w-full pointer-events-none">
          {toastQueue.map((toast) => (
            <div
              key={toast._id}
              className="pointer-events-auto bg-slate-950 text-white rounded-xl border border-slate-800 shadow-lg p-3.5 flex items-start gap-3"
            >
              <MessageSquare className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">{toast.title}</p>
                <p className="text-xs text-slate-300 mt-0.5 line-clamp-2">{toast.message}</p>
                {toast.complaintId && (
                  <button
                    type="button"
                    onClick={() => {
                      dismissToast(toast._id);
                      navigate(`/complaints/${toast.complaintId}`);
                    }}
                    className="mt-1.5 text-xs font-medium text-blue-400 hover:text-blue-300"
                  >
                    Open complaint
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast._id)}
                className="text-slate-400 hover:text-white p-0.5"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
