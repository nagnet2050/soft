import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { 
  Users, 
  Stethoscope, 
  Calendar, 
  DollarSign, 
  TrendingUp,
  Clock,
  AlertCircle,
  Plus,
  ArrowRight
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Dashboard = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState({ low_stock: [], expiring_soon: [] });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, alertsRes] = await Promise.all([
        axios.get(`${API_URL}/api/reports/dashboard`),
        axios.get(`${API_URL}/api/inventory/alerts`)
      ]);
      setStats(statsRes.data);
      setAlerts(alertsRes.data);
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: t('totalPatients'),
      value: stats?.total_patients || 0,
      icon: Users,
      color: 'bg-blue-500',
      link: '/patients'
    },
    {
      title: t('totalDoctors'),
      value: stats?.total_doctors || 0,
      icon: Stethoscope,
      color: 'bg-emerald-500',
      link: '/doctors'
    },
    {
      title: t('todayAppointments'),
      value: stats?.today_appointments || 0,
      icon: Calendar,
      color: 'bg-amber-500',
      link: '/appointments'
    },
    {
      title: t('totalRevenue'),
      value: `${(stats?.total_revenue || 0).toLocaleString()} ${language === 'ar' ? 'ر.س' : 'SAR'}`,
      icon: DollarSign,
      color: 'bg-purple-500',
      link: '/finance'
    }
  ];

  const quickActions = [
    { label: t('addPatient'), icon: Users, action: () => navigate('/patients'), color: 'blue' },
    { label: t('bookAppointment'), icon: Calendar, action: () => navigate('/appointments'), color: 'emerald' },
    { label: t('createPrescription'), icon: TrendingUp, action: () => navigate('/prescriptions'), color: 'amber' },
    { label: t('createInvoice'), icon: DollarSign, action: () => navigate('/finance'), color: 'purple' },
  ];

  const getStatusBadge = (status) => {
    const statusConfig = {
      scheduled: { label: t('scheduled'), variant: 'outline' },
      confirmed: { label: t('confirmed'), variant: 'default' },
      completed: { label: t('completed'), variant: 'secondary' },
      cancelled: { label: t('cancelled'), variant: 'destructive' },
    };
    const config = statusConfig[status] || statusConfig.scheduled;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in" data-testid="dashboard-page">
      {/* Welcome Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
          {language === 'ar' ? `مرحباً، ${user?.name}` : `Welcome, ${user?.name}`}
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          {language === 'ar' ? 'إليك ملخص نشاط العيادة اليوم' : "Here's your clinic activity summary for today"}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <Card 
            key={index}
            className="cursor-pointer hover:shadow-lg transition-all hover:-translate-y-1 border-slate-200 dark:border-slate-800"
            onClick={() => navigate(stat.link)}
            data-testid={`stat-card-${index}`}
          >
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{stat.title}</p>
                  <p className="text-3xl font-bold text-slate-900 dark:text-white mt-2">{stat.value}</p>
                </div>
                <div className={`w-14 h-14 ${stat.color} rounded-2xl flex items-center justify-center shadow-lg`}>
                  <stat.icon className="w-7 h-7 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <Card className="lg:col-span-1 border-slate-200 dark:border-slate-800">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">{t('quickActions')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {quickActions.map((action, index) => (
              <Button
                key={index}
                variant="outline"
                className="w-full justify-start gap-3 h-12 hover:bg-slate-50 dark:hover:bg-slate-800"
                onClick={action.action}
                data-testid={`quick-action-${index}`}
              >
                <div className={`w-8 h-8 bg-${action.color}-100 rounded-lg flex items-center justify-center`}>
                  <action.icon className={`w-4 h-4 text-${action.color}-600`} />
                </div>
                <span>{action.label}</span>
                <Plus className="w-4 h-4 ms-auto text-slate-400" />
              </Button>
            ))}
          </CardContent>
        </Card>

        {/* Recent Appointments */}
        <Card className="lg:col-span-2 border-slate-200 dark:border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-semibold">{t('recentAppointments')}</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('/appointments')} className="gap-1">
              {language === 'ar' ? 'عرض الكل' : 'View All'}
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Button>
          </CardHeader>
          <CardContent>
            {stats?.recent_appointments?.length > 0 ? (
              <div className="space-y-4">
                {stats.recent_appointments.map((apt, index) => (
                  <div 
                    key={apt.id || index}
                    className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <Clock className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">{apt.patient_name || 'Patient'}</p>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          {apt.doctor_name || 'Doctor'} • {apt.appointment_time}
                        </p>
                      </div>
                    </div>
                    <div className="text-end">
                      {getStatusBadge(apt.status)}
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{apt.appointment_date}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>{t('noData')}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Alerts Section */}
      {(alerts.low_stock.length > 0 || alerts.expiring_soon.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {alerts.low_stock.length > 0 && (
            <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/20 dark:border-amber-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold flex items-center gap-2 text-amber-700 dark:text-amber-400">
                  <AlertCircle className="w-5 h-5" />
                  {t('lowStock')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {alerts.low_stock.slice(0, 3).map((item, index) => (
                    <div key={index} className="flex justify-between items-center text-sm">
                      <span className="text-slate-700 dark:text-slate-300">{item.name}</span>
                      <Badge variant="outline" className="bg-amber-100 text-amber-700 border-amber-300">
                        {item.quantity} {item.unit}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {alerts.expiring_soon.length > 0 && (
            <Card className="border-red-200 bg-red-50/50 dark:bg-red-950/20 dark:border-red-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold flex items-center gap-2 text-red-700 dark:text-red-400">
                  <AlertCircle className="w-5 h-5" />
                  {t('expiringSoon')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {alerts.expiring_soon.slice(0, 3).map((item, index) => (
                    <div key={index} className="flex justify-between items-center text-sm">
                      <span className="text-slate-700 dark:text-slate-300">{item.name}</span>
                      <Badge variant="outline" className="bg-red-100 text-red-700 border-red-300">
                        {item.expiry_date}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
