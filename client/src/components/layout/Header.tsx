import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Sun, Moon, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

const Header: React.FC = () => {
  const { user } = useAuth();
  const { isConnected } = useSocket();
  const location = useLocation();

  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
      return true;
    } else if (saved === 'light') {
      document.documentElement.classList.remove('dark');
      return false;
    }
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (prefersDark) {
      document.documentElement.classList.add('dark');
      return true;
    }
    return false;
  });

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setIsDark(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setIsDark(true);
    }
  };

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/':
        return 'Telemetry Dashboard';
      case '/devices':
        return 'Device Manager';
      case '/analytics':
        return 'Historical Analytics';
      case '/alerts':
        return 'Alerts Incident Center';
      default:
        return 'Air Quality Monitor';
    }
  };

  return (
    <header className="h-16 px-8 border-b border-border bg-card flex items-center justify-between shadow-sm sticky top-0 z-40">
      {/* Title */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground m-0">{getPageTitle()}</h1>
      </div>

      {/* Right side items */}
      <div className="flex items-center gap-6">
        {/* Connection Status Badge */}
        <div className="flex items-center gap-2">
          {isConnected ? (
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-500/20">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse-green"></span>
              Live Sync
            </span>
          ) : (
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400 border border-rose-200/50 dark:border-rose-500/20">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse-ring"></span>
              Offline
            </span>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
          title="Toggle Light/Dark Theme"
        >
          {isDark ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
        </button>

        {/* User Card */}
        {user && (
          <div className="flex items-center gap-3 pl-6 border-l border-border">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <User className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-foreground leading-none">{user.name}</span>
              <span className="text-xs text-muted-foreground leading-none mt-1">{user.role}</span>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
