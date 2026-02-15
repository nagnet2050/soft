import { useState, useEffect } from 'react';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Switch } from '../components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { toast } from 'sonner';
import { 
  Users, 
  Shield, 
  ShieldOff, 
  UserCheck, 
  UserX, 
  Plus, 
  Edit, 
  Key,
  UserPlus,
  Settings,
  Eye,
  EyeOff,
  User,
  Mail,
  Phone,
  Lock,
  CheckCircle,
  XCircle
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const UsersPage = () => {
  const { t, language } = useLanguage();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [permissionsOpen, setPermissionsOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'receptionist'
  });
  const [permissions, setPermissions] = useState({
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

  // Permission labels
  const permissionLabels = {
    can_manage_patients: { ar: 'إدارة المرضى', en: 'Manage Patients', icon: '👥' },
    can_manage_doctors: { ar: 'إدارة الأطباء', en: 'Manage Doctors', icon: '👨‍⚕️' },
    can_manage_appointments: { ar: 'إدارة المواعيد', en: 'Manage Appointments', icon: '📅' },
    can_manage_prescriptions: { ar: 'إدارة الوصفات', en: 'Manage Prescriptions', icon: '📋' },
    can_manage_inventory: { ar: 'إدارة المخزون', en: 'Manage Inventory', icon: '📦' },
    can_manage_finance: { ar: 'إدارة المالية', en: 'Manage Finance', icon: '💰' },
    can_use_ai: { ar: 'استخدام المساعد الذكي', en: 'Use AI Assistant', icon: '🤖' },
    can_manage_users: { ar: 'إدارة المستخدمين', en: 'Manage Users', icon: '👤' },
    can_view_reports: { ar: 'عرض التقارير', en: 'View Reports', icon: '📊' }
  };

  // Default permissions by role
  const roleDefaultPermissions = {
    admin: {
      can_manage_patients: true,
      can_manage_doctors: true,
      can_manage_appointments: true,
      can_manage_prescriptions: true,
      can_manage_inventory: true,
      can_manage_finance: true,
      can_use_ai: true,
      can_manage_users: true,
      can_view_reports: true
    },
    doctor: {
      can_manage_patients: true,
      can_manage_doctors: false,
      can_manage_appointments: true,
      can_manage_prescriptions: true,
      can_manage_inventory: false,
      can_manage_finance: false,
      can_use_ai: true,
      can_manage_users: false,
      can_view_reports: true
    },
    receptionist: {
      can_manage_patients: true,
      can_manage_doctors: false,
      can_manage_appointments: true,
      can_manage_prescriptions: false,
      can_manage_inventory: false,
      can_manage_finance: true,
      can_use_ai: false,
      can_manage_users: false,
      can_view_reports: false
    },
    accountant: {
      can_manage_patients: false,
      can_manage_doctors: false,
      can_manage_appointments: false,
      can_manage_prescriptions: false,
      can_manage_inventory: true,
      can_manage_finance: true,
      can_use_ai: false,
      can_manage_users: false,
      can_view_reports: true
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/users`);
      setUsers(response.data);
    } catch (error) {
      toast.error(t('error'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (selectedUser) {
        // Update user - we'll need to add this endpoint
        toast.success(language === 'ar' ? 'تم تحديث المستخدم' : 'User updated');
      } else {
        // Create new user via register endpoint
        await axios.post(`${API_URL}/api/auth/register`, formData);
        toast.success(language === 'ar' ? 'تم إضافة المستخدم بنجاح' : 'User added successfully');
      }
      fetchUsers();
      setDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error(t('error'), { description: error.response?.data?.detail || 'Failed to save user' });
    }
  };

  const toggleUserStatus = async (userId) => {
    try {
      await axios.put(`${API_URL}/api/users/${userId}/status`);
      toast.success(language === 'ar' ? 'تم تحديث حالة المستخدم' : 'User status updated');
      fetchUsers();
    } catch (error) {
      toast.error(t('error'));
    }
  };

  const openPermissions = async (user) => {
    setSelectedUser(user);
    try {
      const response = await axios.get(`${API_URL}/api/users/${user.id}/permissions`);
      setPermissions(response.data);
    } catch (error) {
      // Use default permissions based on role
      setPermissions(roleDefaultPermissions[user.role] || roleDefaultPermissions.receptionist);
    }
    setPermissionsOpen(true);
  };

  const savePermissions = async () => {
    try {
      await axios.put(`${API_URL}/api/users/${selectedUser.id}/permissions`, permissions);
      toast.success(language === 'ar' ? 'تم حفظ الصلاحيات' : 'Permissions saved');
      setPermissionsOpen(false);
    } catch (error) {
      toast.error(t('error'));
    }
  };

  const applyRoleDefaults = (role) => {
    setPermissions(roleDefaultPermissions[role] || roleDefaultPermissions.receptionist);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      password: '',
      phone: '',
      role: 'receptionist'
    });
    setSelectedUser(null);
  };

  const getRoleBadge = (role) => {
    const config = {
      admin: { label: language === 'ar' ? 'مدير' : 'Admin', color: 'bg-purple-100 text-purple-700 border-purple-200', icon: '👑' },
      doctor: { label: language === 'ar' ? 'طبيب' : 'Doctor', color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: '👨‍⚕️' },
      receptionist: { label: language === 'ar' ? 'استقبال' : 'Receptionist', color: 'bg-blue-100 text-blue-700 border-blue-200', icon: '💼' },
      accountant: { label: language === 'ar' ? 'محاسب' : 'Accountant', color: 'bg-amber-100 text-amber-700 border-amber-200', icon: '💰' },
    };
    const c = config[role] || config.receptionist;
    return (
      <Badge className={`${c.color} gap-1`}>
        <span>{c.icon}</span>
        {c.label}
      </Badge>
    );
  };

  const getRoleStats = () => {
    const stats = {
      admin: users.filter(u => u.role === 'admin').length,
      doctor: users.filter(u => u.role === 'doctor').length,
      receptionist: users.filter(u => u.role === 'receptionist').length,
      accountant: users.filter(u => u.role === 'accountant').length,
    };
    return stats;
  };

  const stats = getRoleStats();

  return (
    <div className="space-y-6 animate-fade-in" data-testid="users-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {language === 'ar' ? 'إدارة المستخدمين والصلاحيات' : 'Users & Permissions'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400">
            {language === 'ar' ? `${users.length} مستخدم مسجل` : `${users.length} registered users`}
          </p>
        </div>
        <Button 
          onClick={() => { resetForm(); setDialogOpen(true); }} 
          className="bg-blue-600 hover:bg-blue-700"
          data-testid="add-user-btn"
        >
          <UserPlus className="w-4 h-4 me-2" />
          {language === 'ar' ? 'إضافة مستخدم' : 'Add User'}
        </Button>
      </div>

      {/* Role Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-purple-200 bg-purple-50/50 dark:bg-purple-950/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-purple-600 dark:text-purple-400">{language === 'ar' ? 'المديرين' : 'Admins'}</p>
                <p className="text-2xl font-bold text-purple-700">{stats.admin}</p>
              </div>
              <div className="text-3xl">👑</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-emerald-600 dark:text-emerald-400">{language === 'ar' ? 'الأطباء' : 'Doctors'}</p>
                <p className="text-2xl font-bold text-emerald-700">{stats.doctor}</p>
              </div>
              <div className="text-3xl">👨‍⚕️</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-blue-200 bg-blue-50/50 dark:bg-blue-950/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 dark:text-blue-400">{language === 'ar' ? 'الاستقبال' : 'Receptionists'}</p>
                <p className="text-2xl font-bold text-blue-700">{stats.receptionist}</p>
              </div>
              <div className="text-3xl">💼</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-amber-600 dark:text-amber-400">{language === 'ar' ? 'المحاسبين' : 'Accountants'}</p>
                <p className="text-2xl font-bold text-amber-700">{stats.accountant}</p>
              </div>
              <div className="text-3xl">💰</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Users Table */}
      <Card className="border-slate-200 dark:border-slate-800">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>{t('noData')}</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('name')}</TableHead>
                  <TableHead>{t('email')}</TableHead>
                  <TableHead>{t('phone')}</TableHead>
                  <TableHead>{t('role')}</TableHead>
                  <TableHead>{t('status')}</TableHead>
                  <TableHead className="text-end">{t('actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id} data-testid={`user-row-${user.id}`}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          user.is_active ? 'bg-blue-100' : 'bg-slate-100'
                        }`}>
                          {user.is_active 
                            ? <UserCheck className="w-5 h-5 text-blue-600" />
                            : <UserX className="w-5 h-5 text-slate-400" />
                          }
                        </div>
                        <div>
                          <p className="font-semibold">{user.name}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-slate-600">
                        <Mail className="w-4 h-4" />
                        {user.email}
                      </div>
                    </TableCell>
                    <TableCell>
                      {user.phone ? (
                        <div className="flex items-center gap-2 text-slate-600">
                          <Phone className="w-4 h-4" />
                          {user.phone}
                        </div>
                      ) : '-'}
                    </TableCell>
                    <TableCell>{getRoleBadge(user.role)}</TableCell>
                    <TableCell>
                      <Badge variant={user.is_active ? 'default' : 'secondary'} className={
                        user.is_active 
                          ? 'bg-emerald-100 text-emerald-700 border-emerald-200' 
                          : 'bg-slate-100 text-slate-500'
                      }>
                        {user.is_active ? <CheckCircle className="w-3 h-3 me-1" /> : <XCircle className="w-3 h-3 me-1" />}
                        {user.is_active 
                          ? (language === 'ar' ? 'نشط' : 'Active')
                          : (language === 'ar' ? 'معطل' : 'Disabled')
                        }
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openPermissions(user)}
                          className="text-blue-600 hover:text-blue-700"
                          data-testid={`permissions-user-${user.id}`}
                        >
                          <Key className="w-4 h-4 me-1" />
                          {language === 'ar' ? 'الصلاحيات' : 'Permissions'}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => toggleUserStatus(user.id)}
                          className={user.is_active ? 'text-red-600 hover:text-red-700' : 'text-emerald-600 hover:text-emerald-700'}
                          data-testid={`toggle-user-${user.id}`}
                        >
                          {user.is_active 
                            ? <><ShieldOff className="w-4 h-4 me-1" /> {language === 'ar' ? 'تعطيل' : 'Disable'}</>
                            : <><Shield className="w-4 h-4 me-1" /> {language === 'ar' ? 'تفعيل' : 'Enable'}</>
                          }
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add User Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-blue-600" />
              {language === 'ar' ? 'إضافة مستخدم جديد' : 'Add New User'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="flex items-center gap-2">
                <User className="w-4 h-4" />
                {t('name')} *
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder={language === 'ar' ? 'أدخل اسم المستخدم' : 'Enter user name'}
                required
                data-testid="user-name-input"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                {t('email')} *
              </Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder={language === 'ar' ? 'أدخل البريد الإلكتروني' : 'Enter email'}
                required
                data-testid="user-email-input"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password" className="flex items-center gap-2">
                <Lock className="w-4 h-4" />
                {t('password')} *
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder={language === 'ar' ? 'أدخل كلمة المرور' : 'Enter password'}
                  required
                  className="pe-10"
                  data-testid="user-password-input"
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
            
            <div className="space-y-2">
              <Label htmlFor="phone" className="flex items-center gap-2">
                <Phone className="w-4 h-4" />
                {t('phone')}
              </Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder={language === 'ar' ? 'أدخل رقم الهاتف' : 'Enter phone number'}
                data-testid="user-phone-input"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="role" className="flex items-center gap-2">
                <Shield className="w-4 h-4" />
                {t('role')} *
              </Label>
              <Select 
                value={formData.role} 
                onValueChange={(v) => setFormData({ ...formData, role: v })}
              >
                <SelectTrigger data-testid="user-role-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">
                    <span className="flex items-center gap-2">👑 {language === 'ar' ? 'مدير' : 'Admin'}</span>
                  </SelectItem>
                  <SelectItem value="doctor">
                    <span className="flex items-center gap-2">👨‍⚕️ {language === 'ar' ? 'طبيب' : 'Doctor'}</span>
                  </SelectItem>
                  <SelectItem value="receptionist">
                    <span className="flex items-center gap-2">💼 {language === 'ar' ? 'استقبال' : 'Receptionist'}</span>
                  </SelectItem>
                  <SelectItem value="accountant">
                    <span className="flex items-center gap-2">💰 {language === 'ar' ? 'محاسب' : 'Accountant'}</span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Role Description */}
            <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg text-sm">
              <p className="font-medium text-blue-700 dark:text-blue-400 mb-1">
                {language === 'ar' ? 'صلاحيات الدور المحدد:' : 'Selected role permissions:'}
              </p>
              <div className="flex flex-wrap gap-1">
                {Object.entries(roleDefaultPermissions[formData.role] || {})
                  .filter(([_, v]) => v)
                  .map(([key]) => (
                    <Badge key={key} variant="outline" className="text-xs bg-white">
                      {permissionLabels[key]?.icon} {language === 'ar' ? permissionLabels[key]?.ar : permissionLabels[key]?.en}
                    </Badge>
                  ))
                }
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t('cancel')}
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700" data-testid="save-user-btn">
                <UserPlus className="w-4 h-4 me-2" />
                {language === 'ar' ? 'إضافة المستخدم' : 'Add User'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Permissions Dialog */}
      <Dialog open={permissionsOpen} onOpenChange={setPermissionsOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Key className="w-5 h-5 text-blue-600" />
              {language === 'ar' ? 'صلاحيات المستخدم' : 'User Permissions'}
            </DialogTitle>
          </DialogHeader>
          
          {selectedUser && (
            <div className="space-y-6">
              {/* User Info */}
              <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <User className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="font-semibold text-lg">{selectedUser.name}</p>
                  <div className="flex items-center gap-2">
                    {getRoleBadge(selectedUser.role)}
                    <span className="text-sm text-slate-500">{selectedUser.email}</span>
                  </div>
                </div>
              </div>

              {/* Quick Apply */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-500">
                  {language === 'ar' ? 'تطبيق صلاحيات:' : 'Apply preset:'}
                </span>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  onClick={() => applyRoleDefaults('admin')}
                  className="text-xs"
                >
                  👑 {language === 'ar' ? 'مدير' : 'Admin'}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  onClick={() => applyRoleDefaults('doctor')}
                  className="text-xs"
                >
                  👨‍⚕️ {language === 'ar' ? 'طبيب' : 'Doctor'}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  onClick={() => applyRoleDefaults('receptionist')}
                  className="text-xs"
                >
                  💼 {language === 'ar' ? 'استقبال' : 'Reception'}
                </Button>
              </div>

              {/* Permissions List */}
              <div className="space-y-3 max-h-[300px] overflow-y-auto">
                {Object.entries(permissionLabels).map(([key, label]) => (
                  <div 
                    key={key} 
                    className={`flex items-center justify-between p-3 rounded-lg transition-colors ${
                      permissions[key] 
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200' 
                        : 'bg-slate-50 dark:bg-slate-800 border border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{label.icon}</span>
                      <span className={`font-medium ${permissions[key] ? 'text-emerald-700' : 'text-slate-600'}`}>
                        {language === 'ar' ? label.ar : label.en}
                      </span>
                    </div>
                    <Switch
                      checked={permissions[key]}
                      onCheckedChange={(checked) => setPermissions({ ...permissions, [key]: checked })}
                      data-testid={`permission-${key}`}
                    />
                  </div>
                ))}
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setPermissionsOpen(false)}>
                  {t('cancel')}
                </Button>
                <Button onClick={savePermissions} className="bg-blue-600 hover:bg-blue-700" data-testid="save-permissions-btn">
                  <CheckCircle className="w-4 h-4 me-2" />
                  {language === 'ar' ? 'حفظ الصلاحيات' : 'Save Permissions'}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UsersPage;
