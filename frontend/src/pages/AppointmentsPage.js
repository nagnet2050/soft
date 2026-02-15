import { useState, useEffect } from 'react';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Textarea } from '../components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Calendar } from '../components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { Plus, CalendarIcon, Clock, User, Stethoscope, Edit, Trash2, Check, X, AlertCircle } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const AppointmentsPage = () => {
  const { t, language } = useLanguage();
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [formData, setFormData] = useState({
    patient_id: '',
    doctor_id: '',
    appointment_date: format(new Date(), 'yyyy-MM-dd'),
    appointment_time: '09:00',
    duration_minutes: 30,
    notes: ''
  });

  const timeSlots = [];
  for (let h = 8; h <= 20; h++) {
    for (let m = 0; m < 60; m += 30) {
      timeSlots.push(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
    }
  }

  useEffect(() => {
    fetchData();
  }, [selectedDate]);

  const fetchData = async () => {
    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const [appointmentsRes, patientsRes, doctorsRes] = await Promise.all([
        axios.get(`${API_URL}/api/appointments?date=${dateStr}`),
        axios.get(`${API_URL}/api/patients`),
        axios.get(`${API_URL}/api/doctors`)
      ]);
      setAppointments(appointmentsRes.data);
      setPatients(patientsRes.data);
      setDoctors(doctorsRes.data);
    } catch (error) {
      toast.error(t('error'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/api/appointments`, formData);
      toast.success(language === 'ar' ? 'تم حجز الموعد' : 'Appointment booked');
      fetchData();
      setDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error(t('error'), { description: error.response?.data?.detail });
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await axios.put(`${API_URL}/api/appointments/${id}`, { status });
      toast.success(language === 'ar' ? 'تم تحديث الحالة' : 'Status updated');
      fetchData();
    } catch (error) {
      toast.error(t('error'));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('confirmDelete'))) return;
    try {
      await axios.delete(`${API_URL}/api/appointments/${id}`);
      toast.success(language === 'ar' ? 'تم حذف الموعد' : 'Appointment deleted');
      fetchData();
    } catch (error) {
      toast.error(t('error'));
    }
  };

  const resetForm = () => {
    setFormData({
      patient_id: '',
      doctor_id: '',
      appointment_date: format(selectedDate, 'yyyy-MM-dd'),
      appointment_time: '09:00',
      duration_minutes: 30,
      notes: ''
    });
  };

  const getStatusConfig = (status) => {
    const config = {
      scheduled: { label: t('scheduled'), color: 'bg-blue-100 text-blue-700 border-blue-200', icon: Clock },
      confirmed: { label: t('confirmed'), color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: Check },
      completed: { label: t('completed'), color: 'bg-slate-100 text-slate-700 border-slate-200', icon: Check },
      cancelled: { label: t('cancelled'), color: 'bg-red-100 text-red-700 border-red-200', icon: X },
      no_show: { label: t('noShow'), color: 'bg-amber-100 text-amber-700 border-amber-200', icon: AlertCircle },
    };
    return config[status] || config.scheduled;
  };

  const groupedByDoctor = doctors.map(doctor => ({
    doctor,
    appointments: appointments.filter(a => a.doctor_id === doctor.id).sort((a, b) => a.appointment_time.localeCompare(b.appointment_time))
  }));

  return (
    <div className="space-y-6 animate-fade-in" data-testid="appointments-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('appointments')}</h1>
          <p className="text-slate-500 dark:text-slate-400">
            {format(selectedDate, 'EEEE, d MMMM yyyy', { locale: language === 'ar' ? ar : enUS })}
          </p>
        </div>
        <div className="flex gap-3">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="gap-2" data-testid="date-picker-btn">
                <CalendarIcon className="w-4 h-4" />
                {format(selectedDate, 'dd/MM/yyyy')}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => date && setSelectedDate(date)}
                initialFocus
              />
            </PopoverContent>
          </Popover>
          <Button onClick={() => { resetForm(); setDialogOpen(true); }} className="bg-blue-600 hover:bg-blue-700" data-testid="book-appointment-btn">
            <Plus className="w-4 h-4 me-2" />
            {t('bookAppointment')}
          </Button>
        </div>
      </div>

      {/* Appointments by Doctor */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByDoctor.map(({ doctor, appointments: docAppointments }) => (
            <Card key={doctor.id} className="border-slate-200 dark:border-slate-800">
              <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                    <Stethoscope className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{doctor.name}</CardTitle>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{doctor.specialization}</p>
                  </div>
                  <Badge variant="outline" className="ms-auto">
                    {docAppointments.length} {language === 'ar' ? 'موعد' : 'appointments'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-4">
                {docAppointments.length === 0 ? (
                  <p className="text-center text-slate-500 dark:text-slate-400 py-8">
                    {language === 'ar' ? 'لا توجد مواعيد' : 'No appointments'}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {docAppointments.map((apt) => {
                      const statusConfig = getStatusConfig(apt.status);
                      return (
                        <div
                          key={apt.id}
                          className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700"
                          data-testid={`appointment-${apt.id}`}
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <Clock className="w-4 h-4 text-blue-600" />
                              <span className="font-semibold text-lg">{apt.appointment_time}</span>
                            </div>
                            <Badge className={statusConfig.color}>{statusConfig.label}</Badge>
                          </div>
                          <div className="flex items-center gap-2 mb-3">
                            <User className="w-4 h-4 text-slate-400" />
                            <span className="font-medium">{apt.patient_name || 'Patient'}</span>
                          </div>
                          {apt.notes && (
                            <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">{apt.notes}</p>
                          )}
                          <div className="flex items-center gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                            {apt.status === 'scheduled' && (
                              <>
                                <Button size="sm" variant="outline" className="flex-1" onClick={() => updateStatus(apt.id, 'confirmed')}>
                                  <Check className="w-3 h-3 me-1" />
                                  {t('confirm')}
                                </Button>
                                <Button size="sm" variant="outline" className="text-red-600" onClick={() => updateStatus(apt.id, 'cancelled')}>
                                  <X className="w-3 h-3" />
                                </Button>
                              </>
                            )}
                            {apt.status === 'confirmed' && (
                              <Button size="sm" className="flex-1 bg-emerald-600 hover:bg-emerald-700" onClick={() => updateStatus(apt.id, 'completed')}>
                                <Check className="w-3 h-3 me-1" />
                                {t('completed')}
                              </Button>
                            )}
                            <Button size="sm" variant="ghost" className="text-red-600" onClick={() => handleDelete(apt.id)}>
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}

          {doctors.length === 0 && (
            <Card className="border-slate-200 dark:border-slate-800">
              <CardContent className="py-12 text-center text-slate-500">
                <CalendarIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>{t('noData')}</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Book Appointment Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('bookAppointment')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>{t('selectPatient')} *</Label>
              <Select value={formData.patient_id} onValueChange={(v) => setFormData({ ...formData, patient_id: v })}>
                <SelectTrigger data-testid="select-patient">
                  <SelectValue placeholder={language === 'ar' ? 'اختر المريض' : 'Select patient'} />
                </SelectTrigger>
                <SelectContent>
                  {patients.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name} - {p.phone}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>{t('selectDoctor')} *</Label>
              <Select value={formData.doctor_id} onValueChange={(v) => setFormData({ ...formData, doctor_id: v })}>
                <SelectTrigger data-testid="select-doctor">
                  <SelectValue placeholder={language === 'ar' ? 'اختر الطبيب' : 'Select doctor'} />
                </SelectTrigger>
                <SelectContent>
                  {doctors.map(d => (
                    <SelectItem key={d.id} value={d.id}>{d.name} - {d.specialization}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('date')} *</Label>
                <Input
                  type="date"
                  value={formData.appointment_date}
                  onChange={(e) => setFormData({ ...formData, appointment_date: e.target.value })}
                  required
                  data-testid="appointment-date"
                />
              </div>
              <div className="space-y-2">
                <Label>{t('time')} *</Label>
                <Select value={formData.appointment_time} onValueChange={(v) => setFormData({ ...formData, appointment_time: v })}>
                  <SelectTrigger data-testid="appointment-time">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {timeSlots.map(time => (
                      <SelectItem key={time} value={time}>{time}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t('duration')} ({language === 'ar' ? 'دقيقة' : 'minutes'})</Label>
              <Select 
                value={formData.duration_minutes.toString()} 
                onValueChange={(v) => setFormData({ ...formData, duration_minutes: parseInt(v) })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="15">15</SelectItem>
                  <SelectItem value="30">30</SelectItem>
                  <SelectItem value="45">45</SelectItem>
                  <SelectItem value="60">60</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>{t('notes')}</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t('cancel')}
              </Button>
              <Button 
                type="submit" 
                className="bg-blue-600 hover:bg-blue-700"
                disabled={!formData.patient_id || !formData.doctor_id}
                data-testid="confirm-booking-btn"
              >
                {t('confirm')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AppointmentsPage;
