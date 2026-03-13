// src/client/components/Sidebar.tsx
// Copy this into each project and customise navItems.

import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { toast } from '../lib/toast';

// Declare feather globally (loaded via CDN in index.html)
declare const feather: { replace: () => void };

interface NavItem {
  label: string;
  path: string;
  icon: string; // feather icon name
}

// ✏️ Customise these per app
const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', path: '/',         icon: 'home' },
  // { label: 'Products',  path: '/products', icon: 'box' },
  // { label: 'Customers', path: '/customers',icon: 'users' },
];

interface Props {
  appName: string;
  username: string;
  role: 'admin' | 'user';
}

export function Sidebar({ appName, username, role }: Props) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => { feather.replace(); });

  async function handleLogout() {
    try {
      await api.post('/auth/logout', {});
      navigate('/login');
    } catch {
      toast.error('Logout failed');
    }
  }

  return (
    <>
      {/* Mobile hamburger */}
      <button
        className="fixed top-4 left-4 z-50 md:hidden p-2 rounded bg-gray-800 text-white"
        onClick={() => setOpen(!open)}
      >
        <i data-feather={open ? 'x' : 'menu'} className="w-5 h-5" />
      </button>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-30 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-full w-60 bg-gray-900 text-white z-40
        flex flex-col transition-transform duration-200
        ${open ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0
      `}>
        {/* Logo */}
        <div className="px-6 py-5 border-b border-gray-700">
          <span className="text-lg font-bold tracking-tight">{appName}</span>
        </div>

        {/* Nav links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors
                 ${isActive
                   ? 'bg-indigo-600 text-white'
                   : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                 }`
              }
            >
              <i data-feather={item.icon} className="w-4 h-4 shrink-0" />
              {item.label}
            </NavLink>
          ))}

          {/* Settings — admin only, bottom of nav */}
          {role === 'admin' && (
            <NavLink
              to="/settings"
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors
                 ${isActive
                   ? 'bg-indigo-600 text-white'
                   : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                 }`
              }
            >
              <i data-feather="settings" className="w-4 h-4 shrink-0" />
              Settings
            </NavLink>
          )}
        </nav>

        {/* User info + logout */}
        <div className="px-4 py-4 border-t border-gray-700">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-sm font-bold">
              {username[0]?.toUpperCase()}
            </div>
            <span className="text-sm text-gray-300 truncate">{username}</span>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors w-full"
          >
            <i data-feather="log-out" className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
