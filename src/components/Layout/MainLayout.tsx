import React, { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
  LayoutDashboard,
  AlertTriangle,
  FileText,
  CheckSquare,
  Settings,
  LogOut,
  Bell,
  Search,
  Menu,
  X,
  ChevronDown,
  Users,
  Shield,
} from 'lucide-react';

interface MainLayoutProps {
  children: ReactNode;
}

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Escalations', href: '/escalations', icon: AlertTriangle },
  { name: 'Documents', href: '/documents', icon: FileText },
  { name: 'Approvals', href: '/approvals', icon: CheckSquare },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export default function MainLayout({ children }: MainLayoutProps) {
  const { user, logout, switchUser, availableUsers } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [notificationsOpen, setNotificationsOpen] = React.useState(false);
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);

  const notifications = [
    { id: 1, title: 'New escalation assigned', message: 'ESC-2025-00912 requires your attention', time: '5 min ago', unread: true },
    { id: 2, title: 'Document approved', message: 'HHE-2025-00891 has been approved', time: '1 hour ago', unread: true },
    { id: 3, title: 'Comment mention', message: 'Dr. Wu mentioned you in a comment', time: '2 hours ago', unread: false },
  ];

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'senior_mso': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'mso': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'manager': return 'bg-purple-100 text-purple-800 border-purple-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'senior_mso': return 'Senior MSO';
      case 'mso': return 'MSO';
      case 'manager': return 'Manager';
      default: return role;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-gray-600 bg-opacity-75 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-zava-red rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">Zava</span>
            </div>
            <div>
              <span className="font-semibold text-gray-900 text-sm">Medical Safety</span>
              <p className="text-xs text-gray-500">HHE System</p>
            </div>
          </div>
          <button
            className="lg:hidden p-1 rounded-md hover:bg-gray-100"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-1">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href || 
              (item.href !== '/' && location.pathname.startsWith(item.href));
            return (
              <Link
                key={item.name}
                to={item.href}
                className={`flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                  isActive
                    ? 'bg-red-50 text-zava-red'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <item.icon className={`mr-3 h-5 w-5 ${isActive ? 'text-zava-red' : 'text-gray-400'}`} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Profile Switcher */}
        <div className="border-t border-gray-200 p-4">
          <div className="mb-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center">
                <Users className="w-3 h-3 mr-1" />
                Switch Profile
              </span>
              {user?.role === 'senior_mso' && (
                <span className="flex items-center text-xs text-amber-600">
                  <Shield className="w-3 h-3 mr-1" />
                  Approver
                </span>
              )}
            </div>
            <div className="space-y-1">
              {availableUsers.map((u) => (
                <button
                  key={u.id}
                  onClick={() => switchUser(u.id)}
                  className={`w-full flex items-center p-2 rounded-lg transition-colors ${
                    user?.id === u.id 
                      ? 'bg-red-50 border border-zava-red' 
                      : 'hover:bg-gray-100 border border-transparent'
                  }`}
                >
                  <img 
                    src={u.avatar || '/avatars/default.svg'} 
                    alt={u.fullName}
                    className={`w-8 h-8 rounded-full object-cover ${user?.id === u.id ? 'ring-2 ring-zava-red' : ''}`}
                  />
                  <div className="ml-2 flex-1 text-left">
                    <p className={`text-xs font-medium ${user?.id === u.id ? 'text-zava-red' : 'text-gray-900'}`}>
                      {u.fullName}
                    </p>
                    <div className="flex items-center space-x-1">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${getRoleBadgeColor(u.role)}`}>
                        {getRoleLabel(u.role)}
                      </span>
                    </div>
                  </div>
                  {user?.id === u.id && (
                    <div className="w-2 h-2 rounded-full bg-green-500"></div>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Current User section at bottom */}
        <div className="border-t border-gray-200 p-4">
          <div className="flex items-center">
            <img 
              src={user?.avatar || '/avatars/default.svg'} 
              alt={user?.fullName || 'User'}
              className="w-10 h-10 rounded-full object-cover border-2 border-zava-red"
            />
            <div className="ml-3 flex-1">
              <p className="text-sm font-medium text-gray-900">{user?.fullName}</p>
              <p className="text-xs text-gray-500">{user?.title}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main content area */}
      <div className="lg:pl-64">
        {/* Top header */}
        <header className="sticky top-0 z-30 bg-white border-b border-gray-200">
          <div className="flex items-center justify-between h-16 px-4 sm:px-6 lg:px-8">
            {/* Mobile menu button */}
            <button
              className="lg:hidden p-2 rounded-md hover:bg-gray-100"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5 text-gray-500" />
            </button>

            {/* Search */}
            <div className="flex-1 max-w-lg mx-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search escalations, documents..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zava-red focus:border-transparent"
                />
              </div>
            </div>

            {/* Right side actions */}
            <div className="flex items-center space-x-4">
              {/* Notifications */}
              <div className="relative">
                <button
                  className="relative p-2 rounded-lg hover:bg-gray-100"
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                >
                  <Bell className="w-5 h-5 text-gray-500" />
                  <span className="absolute top-1 right-1 w-2 h-2 bg-zava-red rounded-full"></span>
                </button>

                {notificationsOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <h3 className="font-semibold text-gray-900">Notifications</h3>
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {notifications.map((notification) => (
                        <div
                          key={notification.id}
                          className={`px-4 py-3 hover:bg-gray-50 cursor-pointer ${
                            notification.unread ? 'bg-red-50' : ''
                          }`}
                        >
                          <p className="text-sm font-medium text-gray-900">{notification.title}</p>
                          <p className="text-xs text-gray-500 mt-1">{notification.message}</p>
                          <p className="text-xs text-gray-400 mt-1">{notification.time}</p>
                        </div>
                      ))}
                    </div>
                    <div className="px-4 py-2 border-t border-gray-100">
                      <button className="text-sm text-zava-red hover:underline">View all</button>
                    </div>
                  </div>
                )}
              </div>

              {/* User menu */}
              <div className="relative">
                <button
                  className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100"
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                >
                  <img 
                    src={user?.avatar || '/avatars/default.svg'} 
                    alt={user?.fullName || 'User'}
                    className="w-8 h-8 rounded-full object-cover border border-gray-200"
                  />
                  <div className="hidden sm:block text-left">
                    <p className="text-sm font-medium text-gray-900">{user?.fullName}</p>
                    <p className={`text-[10px] px-1.5 py-0.5 rounded-full border inline-block ${getRoleBadgeColor(user?.role || '')}`}>
                      {getRoleLabel(user?.role || '')}
                    </p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <div className="flex items-center space-x-3">
                        <img 
                          src={user?.avatar || '/avatars/default.svg'} 
                          alt={user?.fullName || 'User'}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                        <div>
                          <p className="text-sm font-medium text-gray-900">{user?.fullName}</p>
                          <p className="text-xs text-gray-500">{user?.email}</p>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${getRoleBadgeColor(user?.role || '')}`}>
                            {getRoleLabel(user?.role || '')}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Link
                      to="/settings"
                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <Settings className="w-4 h-4 mr-2" />
                      Settings
                    </Link>
                    <button
                      onClick={logout}
                      className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>

      {/* Click outside handlers */}
      {(notificationsOpen || userMenuOpen) && (
        <div
          className="fixed inset-0 z-20"
          onClick={() => {
            setNotificationsOpen(false);
            setUserMenuOpen(false);
          }}
        />
      )}
    </div>
  );
}
