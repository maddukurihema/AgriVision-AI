import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CloudSun,
  FileText,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  MessageSquare,
  ScanSearch,
  Sprout,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/detect', label: 'Disease Detection', icon: ScanSearch },
  { to: '/assistant', label: 'AI Agronomy Chat', icon: MessageSquare },
  { to: '/weather', label: 'Weather & Risk', icon: CloudSun },
  { to: '/crops', label: 'Crop Ledger', icon: Sprout },
  { to: '/analytics', label: 'Disease Analytics', icon: BarChart3 },
  { to: '/reports', label: 'Reports & Export', icon: FileText },
];

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Farmer Overview',
  '/detect': 'AI Crop Disease Detection',
  '/assistant': 'AI Farming Assistant',
  '/weather': 'Weather & Moisture Risk',
  '/crops': 'Crop Management',
  '/analytics': 'Disease Analytics',
  '/reports': 'Inspection Reports',
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const pageTitle = ROUTE_TITLES[location.pathname] || 'Workspace';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-stone-200">
      <div>
        <div className="flex items-center justify-between px-6 py-5 border-b border-stone-200">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-emerald-950 whitespace-nowrap shrink-0"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-900 text-white">
              <Leaf className="h-4 w-4" />
            </span>
            <span>AgriVision AI</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="px-3 py-5 space-y-1" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-900 text-white'
                      : 'text-stone-700 hover:bg-emerald-50 hover:text-emerald-950'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-stone-200 p-4">
        <div className="mb-3 px-2">
          <p className="text-sm font-semibold text-stone-900 truncate">
            {user?.fullName || 'Grower'}
          </p>
          <p className="text-xs text-stone-500 truncate">{user?.email}</p>
          {user?.farmLocation && (
            <p className="mt-1 text-xs text-emerald-800 truncate">{user.farmLocation}</p>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors whitespace-nowrap"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f7f9f7] text-stone-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-stone-950/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 bg-white/95 backdrop-blur border-b border-stone-200 px-4 sm:px-8 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg border border-stone-200 p-2 text-stone-700 hover:bg-stone-100"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-stone-400 hidden sm:inline">AgriVision AI</span>
              <span className="text-stone-300 hidden sm:inline">/</span>
              <h1 className="text-base sm:text-lg font-semibold text-stone-900 truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/detect"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              <ScanSearch className="h-4 w-4" />
              <span>New Leaf Scan</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
