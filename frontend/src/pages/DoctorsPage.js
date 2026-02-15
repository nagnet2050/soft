import { useState, useEffect } from 'react';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Checkbox } from '../components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { toast } from 'sonner';
import { Plus, Search, Edit, Trash2, Stethoscope, Phone, Mail, Clock, Upload, Camera } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const DoctorsPage = () => {
  const { t, language } = useLanguage();
  const { hasRole } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    specialization: '',
    phone: '',
    email: '',
    license_number: '',
    profit_share: 0,
    consultation_fee: 0,
    working_days: [],
    working_hours_start: '09:00',
    working_hours_end: '17:00'
  });

  const weekDays = [
    { value: 'sunday', labelAr: 'الأحد', labelEn: 'Sunday' },
    { value: 'monday', labelAr: 'الإثنين', labelEn: 'Monday' },
    { value: 'tuesday', labelAr: 'الثلاثاء', labelEn: 'Tuesday' },
    { value: 'wednesday', labelAr: 'الأربعاء', labelEn: 'Wednesday' },
    { value: 'thursday', labelAr: 'الخميس', labelEn: 'Thursday' },
    { value: 'friday', labelAr: 'الجمعة', labelEn: 'Friday' },
    { value: 'saturday', labelAr: 'السبت', labelEn: 'Saturday' },
  ];

  const specializations = [
    { value: 'general', labelAr: 'طب عام', labelEn: 'General Medicine' },
    { value: 'pediatrics', labelAr: 'طب الأطفال', labelEn: 'Pediatrics' },
    { value: 'cardiology', labelAr: 'القلب', labelEn: 'Cardiology' },
    { value: 'dermatology', labelAr: 'الجلدية', labelEn: 'Dermatology' },
    { value: 'orthopedics', labelAr: 'العظام', labelEn: 'Orthopedics' },
    { value: 'gynecology', labelAr: 'النساء والتوليد', labelEn: 'Gynecology' },
    { value: 'dentistry', labelAr: 'الأسنان', labelEn: 'Dentistry' },
    { value: 'ophthalmology', labelAr: 'العيون', labelEn: 'Ophthalmology' },
    { value: 'ent', labelAr: 'أنف وأذن وحنجرة', labelEn: 'ENT' },
    { value: 'neurology', labelAr: 'الأعصاب', labelEn: 'Neurology' },
  ];

  useEffect(() => {
    fetchDoctors();
  }, []);

  const fetchDoctors = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/doctors`);
      setDoctors(response.data);
    } catch (error) {
      toast.error(t('error'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        profit_share: parseFloat(formData.profit_share),
        consultation_fee: parseFloat(formData.consultation_fee)
      };
      if (selectedDoctor) {
        await axios.put(`${API_URL}/api/doctors/${selectedDoctor.id}`, data);
        toast.success(language === 'ar' ? 'تم تحديث بيانات الطبيب' : 'Doctor updated successfully');
      } else {
        await axios.post(`${API_URL}/api/doctors`, data);
        toast.success(language === 'ar' ? 'تم إضافة الطبيب' : 'Doctor added successfully');
      }
      fetchDoctors();
      setDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error(t('error'), { description: error.response?.data?.detail });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('confirmDelete'))) return;
    try {
      await axios.delete(`${API_URL}/api/doctors/${id}`);
      toast.success(language === 'ar' ? 'تم حذف الطبيب' : 'Doctor deleted');
      fetchDoctors();
    } catch (error) {
      toast.error(t('error'));
    }
  };

  const handlePhotoUpload = async (doctorId, e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      await axios.post(`${API_URL}/api/doctors/${doctorId}/photo`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(language === 'ar' ? 'تم رفع الصورة' : 'Photo uploaded');
      fetchDoctors();
    } catch (error) {
      toast.error(t('error'));
    }
  };

  const handleEdit = (doctor) => {
    setSelectedDoctor(doctor);
    setFormData({
      name: doctor.name,
      specialization: doctor.specialization,
      phone: doctor.phone,
      email: doctor.email || '',
      license_number: doctor.license_number || '',
      profit_share: doctor.profit_share,
      consultation_fee: doctor.consultation_fee,
      working_days: doctor.working_days || [],
      working_hours_start: doctor.working_hours_start,
      working_hours_end: doctor.working_hours_end
    });
    setDialogOpen(true);
  };

  const toggleWorkingDay = (day) => {
    setFormData(prev => ({
      ...prev,
      working_days: prev.working_days.includes(day)
        ? prev.working_days.filter(d => d !== day)
        : [...prev.working_days, day]
    }));
  };

  const resetForm = () => {
    setFormData({
      name: '',
      specialization: '',
      phone: '',
      email: '',
      license_number: '',
      profit_share: 0,
      consultation_fee: 0,
      working_days: [],
      working_hours_start: '09:00',
      working_hours_end: '17:00'
    });
    setSelectedDoctor(null);
  };

  const filteredDoctors = doctors.filter(d => 
    d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.specialization.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getSpecLabel = (spec) => {
    const found = specializations.find(s => s.value === spec);
    return found ? (language === 'ar' ? found.labelAr : found.labelEn) : spec;
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="doctors-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('doctors')}</h1>
          <p className="text-slate-500 dark:text-slate-400">
            {language === 'ar' ? `${doctors.length} طبيب` : `${doctors.length} doctors`}
          </p>
        </div>
        {hasRole('admin') && (
          <Button onClick={() => { resetForm(); setDialogOpen(true); }} className="bg-blue-600 hover:bg-blue-700" data-testid="add-doctor-btn">
            <Plus className="w-4 h-4 me-2" />
            {t('addDoctor')}
          </Button>
        )}
      </div>

      {/* Search */}
      <Card className="border-slate-200 dark:border-slate-800">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder={language === 'ar' ? 'بحث بالاسم أو التخصص...' : 'Search by name or specialization...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="ps-10"
              data-testid="search-doctors"
            />
          </div>
        </CardContent>
      </Card>

      {/* Doctors Grid/Table */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="col-span-full text-center py-12 text-slate-500">
            <Stethoscope className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>{t('noData')}</p>
          </div>
        ) : (
          filteredDoctors.map((doctor) => (
            <Card key={doctor.id} className="border-slate-200 dark:border-slate-800 hover:shadow-lg transition-shadow" data-testid={`doctor-card-${doctor.id}`}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      {doctor.photo ? (
                        <img src={doctor.photo} alt={doctor.name} className="w-14 h-14 rounded-full object-cover" />
                      ) : (
                        <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center">
                          <Stethoscope className="w-7 h-7 text-emerald-600" />
                        </div>
                      )}
                      {hasRole('admin') && (
                        <label className="absolute -bottom-1 -right-1 w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-blue-700 transition-colors">
                          <Camera className="w-3 h-3 text-white" />
                          <input
                            type="file"
                            className="hidden"
                            accept="image/*"
                            onChange={(e) => handlePhotoUpload(doctor.id, e)}
                          />
                        </label>
                      )}
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">{doctor.name}</h3>
                      <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 mt-1">
                        {getSpecLabel(doctor.specialization)}
                      </Badge>
                    </div>
                  </div>
                  {hasRole('admin') && (
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(doctor)} data-testid={`edit-doctor-${doctor.id}`}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-red-600" onClick={() => handleDelete(doctor.id)} data-testid={`delete-doctor-${doctor.id}`}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                    <Phone className="w-4 h-4" />
                    <span>{doctor.phone}</span>
                  </div>
                  {doctor.email && (
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                      <Mail className="w-4 h-4" />
                      <span>{doctor.email}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                    <Clock className="w-4 h-4" />
                    <span>{doctor.working_hours_start} - {doctor.working_hours_end}</span>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">{t('consultationFee')}</span>
                    <span className="font-semibold">{doctor.consultation_fee} {language === 'ar' ? 'ج.م' : 'EGP'}</span>
                  </div>
                  {hasRole('admin', 'accountant') && (
                    <div className="flex justify-between text-sm mt-2">
                      <span className="text-slate-500">{t('profitShare')}</span>
                      <span className="font-semibold">{doctor.profit_share}%</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedDoctor ? t('editDoctor') : t('addDoctor')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">{t('name')} *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  data-testid="doctor-name-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="specialization">{t('specialization')} *</Label>
                <select
                  id="specialization"
                  value={formData.specialization}
                  onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                  required
                  className="w-full h-10 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  data-testid="doctor-spec-select"
                >
                  <option value="">{language === 'ar' ? 'اختر التخصص' : 'Select specialization'}</option>
                  {specializations.map(spec => (
                    <option key={spec.value} value={spec.value}>
                      {language === 'ar' ? spec.labelAr : spec.labelEn}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">{t('phone')} *</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                  data-testid="doctor-phone-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">{t('email')}</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="license_number">{t('licenseNumber')}</Label>
                <Input
                  id="license_number"
                  value={formData.license_number}
                  onChange={(e) => setFormData({ ...formData, license_number: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="consultation_fee">{t('consultationFee')}</Label>
                <Input
                  id="consultation_fee"
                  type="number"
                  value={formData.consultation_fee}
                  onChange={(e) => setFormData({ ...formData, consultation_fee: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="profit_share">{t('profitShare')} (%)</Label>
                <Input
                  id="profit_share"
                  type="number"
                  min="0"
                  max="100"
                  value={formData.profit_share}
                  onChange={(e) => setFormData({ ...formData, profit_share: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t('workingHours')}</Label>
              <div className="flex gap-4">
                <Input
                  type="time"
                  value={formData.working_hours_start}
                  onChange={(e) => setFormData({ ...formData, working_hours_start: e.target.value })}
                  className="w-32"
                />
                <span className="self-center">-</span>
                <Input
                  type="time"
                  value={formData.working_hours_end}
                  onChange={(e) => setFormData({ ...formData, working_hours_end: e.target.value })}
                  className="w-32"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t('workingDays')}</Label>
              <div className="flex flex-wrap gap-2">
                {weekDays.map(day => (
                  <div
                    key={day.value}
                    onClick={() => toggleWorkingDay(day.value)}
                    className={`px-4 py-2 rounded-lg cursor-pointer transition-all ${
                      formData.working_days.includes(day.value)
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {language === 'ar' ? day.labelAr : day.labelEn}
                  </div>
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t('cancel')}
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700" data-testid="save-doctor-btn">
                {t('save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DoctorsPage;
