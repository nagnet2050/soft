import { useState, useEffect } from 'react';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { toast } from 'sonner';
import { Users, Shield, ShieldOff, UserCheck, UserX } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const UsersPage = () => {
  const { t, language } = useLanguage();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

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

  const toggleUserStatus = async (userId) => {
    try {
      await axios.put(`${API_URL}/api/users/${userId}/status`);
      toast.success(language === 'ar' ? 'تم تحديث حالة المستخدم' : 'User status updated');
      fetchUsers();
    } catch (error) {
      toast.error(t('error'));
    }
  };

  const getRoleBadge = (role) => {
    const config = {
      admin: { label: t('admin'), color: 'bg-purple-100 text-purple-700 border-purple-200' },
      doctor: { label: t('doctor'), color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
      receptionist: { label: t('receptionist'), color: 'bg-blue-100 text-blue-700 border-blue-200' },
      accountant: { label: t('accountant'), color: 'bg-amber-100 text-amber-700 border-amber-200' },
    };
    const c = config[role] || config.receptionist;
    return <Badge className={c.color}>{c.label}</Badge>;
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="users-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {language === 'ar' ? 'إدارة المستخدمين' : 'User Management'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400">
            {language === 'ar' ? `${users.length} مستخدم مسجل` : `${users.length} registered users`}
          </p>
        </div>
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
                        {user.name}
                      </div>
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{user.phone || '-'}</TableCell>
                    <TableCell>{getRoleBadge(user.role)}</TableCell>
                    <TableCell>
                      <Badge variant={user.is_active ? 'default' : 'secondary'} className={
                        user.is_active 
                          ? 'bg-emerald-100 text-emerald-700 border-emerald-200' 
                          : 'bg-slate-100 text-slate-500'
                      }>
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
    </div>
  );
};

export default UsersPage;
