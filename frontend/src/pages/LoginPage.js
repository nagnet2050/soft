import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';
import { Activity, Languages, Eye, EyeOff } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const LoginPage = () => {
  const { login, register } = useAuth();
  const { t, language, toggleLanguage, direction } = useLanguage();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [clinicSettings, setClinicSettings] = useState(null);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    phone: '',
    role: 'receptionist'
  });

  useEffect(() => {
    fetchClinicSettings();
  }, []);

  const fetchClinicSettings = async () => {
    try {
      // Use public endpoint that doesn't require authentication
      const response = await axios.get(`${API_URL}/api/public/clinic-info`);
      setClinicSettings(response.data);
    } catch (error) {
      console.log('Using default settings');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        await login(formData.email, formData.password);
        toast.success(t('success'), { description: t('welcomeBack') });
      } else {
        await register(formData);
        toast.success(t('success'));
      }
    } catch (error) {
      toast.error(t('error'), { description: error.response?.data?.detail || error.message });
    } finally {
      setLoading(false);
    }
  };

  const clinicName = language === 'ar' 
    ? (clinicSettings?.name_ar || t('appName'))
    : (clinicSettings?.name || t('appName'));

  return (
    <div className="min-h-screen flex" dir={direction}>
      {/* Left side - Image */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-blue-600 to-emerald-600">
        <div className="absolute inset-0 bg-black/20" />
        <img
          src="https://images.unsplash.com/photo-1758691462126-2ee47c8bf9e7?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200"
          alt="Medical"
          className="object-cover w-full h-full opacity-60"
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-12">
          {clinicSettings?.logo ? (
            <img src={clinicSettings.logo} alt="Clinic Logo" className="w-32 h-32 object-contain mb-6 bg-white/20 rounded-2xl p-4" />
          ) : (
            <Activity className="w-20 h-20 mb-6" />
          )}
          <h1 className="text-5xl font-bold mb-4">{clinicName}</h1>
          <p className="text-xl text-center opacity-90 max-w-md">
            {language === 'ar' 
              ? 'نظام متكامل لإدارة العيادات الطبية بأحدث التقنيات' 
              : 'Comprehensive Clinic Management System with Latest Technologies'}
          </p>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-slate-50 dark:bg-slate-950">
        <div className="w-full max-w-md">
          {/* Language Toggle */}
          <div className="flex justify-end mb-8">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleLanguage}
              className="gap-2"
              data-testid="login-language-toggle"
            >
              <Languages className="w-4 h-4" />
              {language === 'ar' ? 'English' : 'عربي'}
            </Button>
          </div>

          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
            {clinicSettings?.logo ? (
              <img src={clinicSettings.logo} alt="Clinic Logo" className="w-12 h-12 object-contain rounded-xl" />
            ) : (
              <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center">
                <Activity className="w-7 h-7 text-white" />
              </div>
            )}
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{clinicName}</span>
          </div>

          <Card className="border-0 shadow-xl">
            <CardHeader className="space-y-1 pb-6">
              <CardTitle className="text-2xl font-bold text-center">
                {isLogin ? t('welcomeBack') : t('register')}
              </CardTitle>
              <CardDescription className="text-center">
                {isLogin ? t('loginSubtitle') : (language === 'ar' ? 'أنشئ حسابك الجديد' : 'Create your new account')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {!isLogin && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="name">{t('name')}</Label>
                      <Input
                        id="name"
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder={language === 'ar' ? 'أدخل اسمك' : 'Enter your name'}
                        required={!isLogin}
                        data-testid="register-name-input"
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">{t('phone')}</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder={language === 'ar' ? 'أدخل رقم الهاتف' : 'Enter phone number'}
                        data-testid="register-phone-input"
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="role">{t('role')}</Label>
                      <Select
                        value={formData.role}
                        onValueChange={(value) => setFormData({ ...formData, role: value })}
                      >
                        <SelectTrigger data-testid="register-role-select" className="h-11">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">{t('admin')}</SelectItem>
                          <SelectItem value="doctor">{t('doctor')}</SelectItem>
                          <SelectItem value="receptionist">{t('receptionist')}</SelectItem>
                          <SelectItem value="accountant">{t('accountant')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email">{t('email')}</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder={language === 'ar' ? 'أدخل بريدك الإلكتروني' : 'Enter your email'}
                    required
                    data-testid="email-input"
                    className="h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">{t('password')}</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder={language === 'ar' ? 'أدخل كلمة المرور' : 'Enter your password'}
                      required
                      data-testid="password-input"
                      className="h-11 pe-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute top-1/2 -translate-y-1/2 end-3 text-slate-500 hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-medium"
                  disabled={loading}
                  data-testid="submit-btn"
                >
                  {loading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
                  ) : (
                    isLogin ? t('login') : t('register')
                  )}
                </Button>
              </form>

              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                  data-testid="toggle-auth-mode"
                >
                  {isLogin ? t('noAccount') : t('hasAccount')}
                  <span className="ms-1 underline">
                    {isLogin ? t('register') : t('login')}
                  </span>
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
