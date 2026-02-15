import { useState, useEffect } from 'react';
import axios from 'axios';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Button } from '../ui/button';
import { ScrollArea } from '../ui/scroll-area';
import { 
  LayoutDashboard, 
  Users, 
  Stethoscope, 
  Calendar, 
  FileText, 
  Package, 
  DollarSign,
  Bot,
  Settings,
  LogOut,
  Menu,
  X,
  Languages,
  Activity,
  UserCog
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const { t, language, toggleLanguage, direction } = useLanguage();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [clinicSettings, setClinicSettings] = useState(null);

  useEffect(() => {
    fetchClinicSettings();
  }, []);

  const fetchClinicSettings = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/settings/clinic`);
      setClinicSettings(response.data);
    } catch (error) {
      console.log('Using default settings');
    }
  };

  const clinicName = language === 'ar' 
    ? (clinicSettings?.name_ar || t('appName'))
    : (clinicSettings?.name || t('appName'));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: t('dashboard'), roles: ['admin', 'doctor', 'receptionist', 'accountant'] },
    { path: '/patients', icon: Users, label: t('patients'), roles: ['admin', 'doctor', 'receptionist'] },
    { path: '/doctors', icon: Stethoscope, label: t('doctors'), roles: ['admin', 'receptionist'] },
    { path: '/appointments', icon: Calendar, label: t('appointments'), roles: ['admin', 'doctor', 'receptionist'] },
    { path: '/prescriptions', icon: FileText, label: t('prescriptions'), roles: ['admin', 'doctor'] },
    { path: '/inventory', icon: Package, label: t('inventory'), roles: ['admin', 'accountant'] },
    { path: '/finance', icon: DollarSign, label: t('finance'), roles: ['admin', 'accountant', 'receptionist'] },
    { path: '/ai-assistant', icon: Bot, label: t('aiAssistant'), roles: ['admin', 'doctor'] },
    { path: '/users', icon: UserCog, label: language === 'ar' ? 'المستخدمين' : 'Users', roles: ['admin'] },
    { path: '/settings', icon: Settings, label: t('settings'), roles: ['admin'] },
  ];

  const filteredNavItems = navItems.filter(item => item.roles.includes(user?.role));

  const NavContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-6 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          {clinicSettings?.logo ? (
            <img src={clinicSettings.logo} alt="Logo" className="w-10 h-10 object-contain rounded-xl" />
          ) : (
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
              <Activity className="w-6 h-6 text-white" />
            </div>
          )}
          <span className="text-xl font-bold text-slate-900 dark:text-white">{clinicName}</span>
        </div>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-1">
          {filteredNavItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </ScrollArea>

      {/* User Section */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 mb-4 px-2">
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
            <span className="text-blue-600 font-semibold">{user?.name?.charAt(0)}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{user?.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t(user?.role)}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={toggleLanguage}
            className="flex-1"
            data-testid="language-toggle"
          >
            <Languages className="w-4 h-4 me-2" />
            {language === 'ar' ? 'EN' : 'عربي'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className="flex-1 text-red-600 hover:text-red-700 hover:bg-red-50"
            data-testid="logout-btn"
          >
            <LogOut className="w-4 h-4 me-2" />
            {t('logout')}
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950" dir={direction}>
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 z-40 flex items-center px-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          data-testid="mobile-menu-btn"
        >
          {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </Button>
        <div className="flex items-center gap-2 ms-3">
          {clinicSettings?.logo ? (
            <img src={clinicSettings.logo} alt="Logo" className="w-6 h-6 object-contain rounded" />
          ) : (
            <Activity className="w-6 h-6 text-blue-600" />
          )}
          <span className="font-bold text-slate-900 dark:text-white">{clinicName}</span>
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 ${direction === 'rtl' ? 'right-0' : 'left-0'} h-full w-64 bg-white dark:bg-slate-900 border-e border-slate-200 dark:border-slate-800 z-50 transform transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : direction === 'rtl' ? 'translate-x-full' : '-translate-x-full'
        }`}
      >
        <NavContent />
      </aside>

      {/* Main Content */}
      <main className={`lg:${direction === 'rtl' ? 'mr-64' : 'ml-64'} pt-16 lg:pt-0`} style={{ marginInlineStart: '16rem' }}>
        <div className="p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
