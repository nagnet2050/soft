import { useState, useEffect } from 'react';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Badge } from '../components/ui/badge';
import { Switch } from '../components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { toast } from 'sonner';
import { Settings, Building2, Upload, Users, Shield, Save, Image } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const SettingsPage = () => {
  const { t, language } = useLanguage();
  const { hasRole } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [permissionsDialogOpen, setPermissionsDialogOpen] = useState(false);
  const [clinicSettings, setClinicSettings] = useState({
    name: '',
    name_ar: '',
    address: '',
    phone: '',
    email: '',
    prescription_header: '',
    prescription_footer: '',
    logo: null
  });
  const [userPermissions, setUserPermissions] = useState({
    can_manage_patients: true,
    can_manage_doctors: false,
    can_manage_appointments: true,
    can_manage_prescriptions: false,
    can_manage_inventory: false,
    can_manage_finance: false,
    can_use_ai: false,
    can_manage_users: false,
    can_view_reports: false
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [settingsRes, usersRes] = await Promise.all([
        axios.get(`${API_URL}/api/settings/clinic`),
        axios.get(`${API_URL}/api/users`)
      ]);
      setClinicSettings(settingsRes.data);
      setUsers(usersRes.data);
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      await axios.put(`${API_URL}/api/settings/clinic`, clinicSettings);
      toast.success(language === 'ar' ? 'تم حفظ الإعدادات' : 'Settings saved');
    } catch (error) {
      toast.error(t('error'));
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(`${API_URL}/api/settings/clinic/logo`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setClinicSettings({ ...clinicSettings, logo: response.data.logo });
      toast.success(language === 'ar' ? 'تم رفع الشعار' : 'Logo uploaded');
    } catch (error) {
      toast.error(t('error'));
    }
  };

  const openPermissionsDialog = async (user) => {
    setSelectedUser(user);
    try {
      const response = await axios.get(`${API_URL}/api/users/${user.id}/permissions`);
      setUserPermissions(response.data);
    } catch (error) {
      console.error('Error fetching permissions:', error);
    }
    setPermissionsDialogOpen(true);
  };

  const handleSavePermissions = async () => {
    try {
      await axios.put(`${API_URL}/api/users/${selectedUser.id}/permissions`, userPermissions);
      toast.success(language === 'ar' ? 'تم حفظ الصلاحيات' : 'Permissions saved');
      setPermissionsDialogOpen(false);
    } catch (error) {
      toast.error(t('error'));
    }
  };

  const toggleUserStatus = async (userId) => {
    try {
      await axios.put(`${API_URL}/api/users/${userId}/status`);
      toast.success(language === 'ar' ? 'تم تحديث الحالة' : 'Status updated');
      fetchData();
    } catch (error) {
      toast.error(t('error'));
    }
  };

  const getRoleBadge = (role) => {
    const config = {
      admin: { label: t('admin'), color: 'bg-purple-100 text-purple-700' },
      doctor: { label: t('doctor'), color: 'bg-emerald-100 text-emerald-700' },
      receptionist: { label: t('receptionist'), color: 'bg-blue-100 text-blue-700' },
      accountant: { label: t('accountant'), color: 'bg-amber-100 text-amber-700' },
    };
    const c = config[role] || config.receptionist;
    return <Badge className={c.color}>{c.label}</Badge>;
  };

  const permissionLabels = {
    can_manage_patients: language === 'ar' ? 'إدارة المرضى' : 'Manage Patients',
    can_manage_doctors: language === 'ar' ? 'إدارة الأطباء' : 'Manage Doctors',
    can_manage_appointments: language === 'ar' ? 'إدارة المواعيد' : 'Manage Appointments',
    can_manage_prescriptions: language === 'ar' ? 'إدارة الوصفات' : 'Manage Prescriptions',
    can_manage_inventory: language === 'ar' ? 'إدارة المخزون' : 'Manage Inventory',
    can_manage_finance: language === 'ar' ? 'إدارة المالية' : 'Manage Finance',
    can_use_ai: language === 'ar' ? 'استخدام المساعد الذكي' : 'Use AI Assistant',
    can_manage_users: language === 'ar' ? 'إدارة المستخدمين' : 'Manage Users',
    can_view_reports: language === 'ar' ? 'عرض التقارير' : 'View Reports',
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in" data-testid="settings-page">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
          <Settings className="w-6 h-6 text-blue-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {language === 'ar' ? 'الإعدادات' : 'Settings'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400">
            {language === 'ar' ? 'إعدادات العيادة والمستخدمين' : 'Clinic and user settings'}
          </p>
        </div>
      </div>

      <Tabs defaultValue="clinic" className="space-y-6">
        <TabsList>
          <TabsTrigger value="clinic" className="gap-2">
            <Building2 className="w-4 h-4" />
            {language === 'ar' ? 'العيادة' : 'Clinic'}
          </TabsTrigger>
          <TabsTrigger value="users" className="gap-2">
            <Users className="w-4 h-4" />
            {language === 'ar' ? 'المستخدمين' : 'Users'}
          </TabsTrigger>
        </TabsList>

        {/* Clinic Settings Tab */}
        <TabsContent value="clinic">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Logo Section */}
            <Card className="border-slate-200 dark:border-slate-800">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Image className="w-5 h-5" />
                  {language === 'ar' ? 'شعار العيادة' : 'Clinic Logo'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="w-full aspect-square border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl flex items-center justify-center overflow-hidden bg-slate-50 dark:bg-slate-800">
                  {clinicSettings.logo ? (
                    <img src={clinicSettings.logo} alt="Clinic Logo" className="w-full h-full object-contain p-4" />
                  ) : (
                    <div className="text-center text-slate-400">
                      <Building2 className="w-16 h-16 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">{language === 'ar' ? 'لا يوجد شعار' : 'No logo'}</p>
                    </div>
                  )}
                </div>
                <Label htmlFor="logo-upload" className="cursor-pointer">
                  <div className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-center transition-colors flex items-center justify-center gap-2">
                    <Upload className="w-4 h-4" />
                    {language === 'ar' ? 'رفع شعار' : 'Upload Logo'}
                  </div>
                  <input
                    id="logo-upload"
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleLogoUpload}
                  />
                </Label>
              </CardContent>
            </Card>

            {/* Clinic Info */}
            <Card className="lg:col-span-2 border-slate-200 dark:border-slate-800">
              <CardHeader>
                <CardTitle className="text-lg">
                  {language === 'ar' ? 'معلومات العيادة' : 'Clinic Information'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{language === 'ar' ? 'اسم العيادة (إنجليزي)' : 'Clinic Name (English)'}</Label>
                    <Input
                      value={clinicSettings.name || ''}
                      onChange={(e) => setClinicSettings({ ...clinicSettings, name: e.target.value })}
                      placeholder="ShifaFlow Clinic"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{language === 'ar' ? 'اسم العيادة (عربي)' : 'Clinic Name (Arabic)'}</Label>
                    <Input
                      value={clinicSettings.name_ar || ''}
                      onChange={(e) => setClinicSettings({ ...clinicSettings, name_ar: e.target.value })}
                      placeholder="عيادة شفاء فلو"
                      dir="rtl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{language === 'ar' ? 'الهاتف' : 'Phone'}</Label>
                    <Input
                      value={clinicSettings.phone || ''}
                      onChange={(e) => setClinicSettings({ ...clinicSettings, phone: e.target.value })}
                      placeholder="+20 123 456 7890"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{language === 'ar' ? 'البريد الإلكتروني' : 'Email'}</Label>
                    <Input
                      value={clinicSettings.email || ''}
                      onChange={(e) => setClinicSettings({ ...clinicSettings, email: e.target.value })}
                      placeholder="clinic@example.com"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>{language === 'ar' ? 'العنوان' : 'Address'}</Label>
                  <Textarea
                    value={clinicSettings.address || ''}
                    onChange={(e) => setClinicSettings({ ...clinicSettings, address: e.target.value })}
                    rows={2}
                  />
                </div>
                <div className="space-y-2">
                  <Label>{language === 'ar' ? 'رأس الوصفة الطبية' : 'Prescription Header'}</Label>
                  <Textarea
                    value={clinicSettings.prescription_header || ''}
                    onChange={(e) => setClinicSettings({ ...clinicSettings, prescription_header: e.target.value })}
                    rows={2}
                    placeholder={language === 'ar' ? 'نص يظهر في أعلى الوصفة الطبية' : 'Text to appear at the top of prescriptions'}
                  />
                </div>
                <div className="space-y-2">
                  <Label>{language === 'ar' ? 'تذييل الوصفة الطبية' : 'Prescription Footer'}</Label>
                  <Textarea
                    value={clinicSettings.prescription_footer || ''}
                    onChange={(e) => setClinicSettings({ ...clinicSettings, prescription_footer: e.target.value })}
                    rows={2}
                    placeholder={language === 'ar' ? 'نص يظهر في أسفل الوصفة الطبية' : 'Text to appear at the bottom of prescriptions'}
                  />
                </div>
                <Button onClick={handleSaveSettings} disabled={saving} className="bg-blue-600 hover:bg-blue-700">
                  <Save className="w-4 h-4 me-2" />
                  {saving ? (language === 'ar' ? 'جاري الحفظ...' : 'Saving...') : (language === 'ar' ? 'حفظ الإعدادات' : 'Save Settings')}
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Shield className="w-5 h-5" />
                {language === 'ar' ? 'إدارة المستخدمين والصلاحيات' : 'User & Permission Management'}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('name')}</TableHead>
                    <TableHead>{t('email')}</TableHead>
                    <TableHead>{t('role')}</TableHead>
                    <TableHead>{t('status')}</TableHead>
                    <TableHead className="text-end">{t('actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{getRoleBadge(user.role)}</TableCell>
                      <TableCell>
                        <Badge className={user.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}>
                          {user.is_active ? (language === 'ar' ? 'نشط' : 'Active') : (language === 'ar' ? 'معطل' : 'Disabled')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openPermissionsDialog(user)}
                          >
                            <Shield className="w-4 h-4 me-1" />
                            {language === 'ar' ? 'الصلاحيات' : 'Permissions'}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleUserStatus(user.id)}
                            className={user.is_active ? 'text-red-600' : 'text-emerald-600'}
                          >
                            {user.is_active ? (language === 'ar' ? 'تعطيل' : 'Disable') : (language === 'ar' ? 'تفعيل' : 'Enable')}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Permissions Dialog */}
      <Dialog open={permissionsDialogOpen} onOpenChange={setPermissionsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {language === 'ar' ? `صلاحيات ${selectedUser?.name}` : `${selectedUser?.name}'s Permissions`}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {Object.entries(permissionLabels).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between">
                <Label htmlFor={key}>{label}</Label>
                <Switch
                  id={key}
                  checked={userPermissions[key] || false}
                  onCheckedChange={(checked) => setUserPermissions({ ...userPermissions, [key]: checked })}
                />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPermissionsDialogOpen(false)}>
              {t('cancel')}
            </Button>
            <Button onClick={handleSavePermissions} className="bg-blue-600 hover:bg-blue-700">
              {t('save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SettingsPage;
