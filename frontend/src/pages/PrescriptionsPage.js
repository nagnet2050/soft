import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import { Plus, FileText, Printer, Eye, Trash2, Pill, Clock, Palette, Stethoscope, Phone, MapPin, Mail, Calendar, User } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const PrescriptionsPage = () => {
  const { t, language } = useLanguage();
  const [prescriptions, setPrescriptions] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [clinicSettings, setClinicSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState('classic');
  const printRef = useRef();
  
  // Prescription templates
  const templates = [
    { id: 'classic', nameAr: 'كلاسيكي', nameEn: 'Classic', icon: '📋' },
    { id: 'modern', nameAr: 'عصري', nameEn: 'Modern', icon: '✨' },
    { id: 'elegant', nameAr: 'أنيق', nameEn: 'Elegant', icon: '💎' },
    { id: 'minimal', nameAr: 'بسيط', nameEn: 'Minimal', icon: '📄' },
  ];
  
  const [formData, setFormData] = useState({
    patient_id: '',
    doctor_id: '',
    diagnosis: '',
    notes: '',
    medicines: [{ medicine_name: '', dosage: '', frequency: '', duration: '', instructions: '' }]
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [prescriptionsRes, patientsRes, doctorsRes, settingsRes] = await Promise.all([
        axios.get(`${API_URL}/api/prescriptions`),
        axios.get(`${API_URL}/api/patients`),
        axios.get(`${API_URL}/api/doctors`),
        axios.get(`${API_URL}/api/settings/clinic`)
      ]);
      setPrescriptions(prescriptionsRes.data);
      setPatients(patientsRes.data);
      setDoctors(doctorsRes.data);
      setClinicSettings(settingsRes.data);
    } catch (error) {
      toast.error(t('error'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const validMedicines = formData.medicines.filter(m => m.medicine_name.trim());
      await axios.post(`${API_URL}/api/prescriptions`, {
        ...formData,
        medicines: validMedicines
      });
      toast.success(language === 'ar' ? 'تم إنشاء الوصفة' : 'Prescription created');
      fetchData();
      setDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error(t('error'), { description: error.response?.data?.detail });
    }
  };

  const addMedicine = () => {
    setFormData({
      ...formData,
      medicines: [...formData.medicines, { medicine_name: '', dosage: '', frequency: '', duration: '', instructions: '' }]
    });
  };

  const updateMedicine = (index, field, value) => {
    const updated = [...formData.medicines];
    updated[index][field] = value;
    setFormData({ ...formData, medicines: updated });
  };

  const removeMedicine = (index) => {
    if (formData.medicines.length > 1) {
      setFormData({
        ...formData,
        medicines: formData.medicines.filter((_, i) => i !== index)
      });
    }
  };

  const viewPrescription = (prescription) => {
    setSelectedPrescription(prescription);
    setViewOpen(true);
  };

  const handlePrint = () => {
    const content = printRef.current;
    const printWindow = window.open('', '_blank');
    const logoHtml = clinicSettings?.logo ? `<img src="${clinicSettings.logo}" alt="Logo" style="max-height: 80px; margin-bottom: 10px;" />` : '';
    const clinicName = language === 'ar' ? (clinicSettings?.name_ar || 'شفاء فلو') : (clinicSettings?.name || 'ShifaFlow');
    const headerText = clinicSettings?.prescription_header || '';
    const footerText = clinicSettings?.prescription_footer || '';
    
    printWindow.document.write(`
      <html>
        <head>
          <title>Prescription - ${selectedPrescription?.patient_name}</title>
          <style>
            body { font-family: 'Cairo', Arial, sans-serif; padding: 40px; direction: ${language === 'ar' ? 'rtl' : 'ltr'}; }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #2563eb; padding-bottom: 20px; }
            .header h1 { color: #2563eb; margin: 0; }
            .header-text { color: #64748b; font-size: 14px; margin-top: 10px; }
            .logo { max-height: 80px; margin-bottom: 10px; }
            .info { display: flex; justify-content: space-between; margin-bottom: 20px; }
            .info-item { margin-bottom: 10px; }
            .label { font-weight: bold; color: #64748b; }
            .medicines { width: 100%; border-collapse: collapse; margin-top: 20px; }
            .medicines th, .medicines td { border: 1px solid #e2e8f0; padding: 12px; text-align: ${language === 'ar' ? 'right' : 'left'}; }
            .medicines th { background: #f1f5f9; }
            .footer { margin-top: 40px; text-align: center; color: #64748b; font-size: 12px; }
            .footer-text { color: #64748b; font-size: 12px; margin-top: 20px; text-align: center; }
            .signature { margin-top: 60px; text-align: ${language === 'ar' ? 'left' : 'right'}; }
          </style>
        </head>
        <body>
          <div class="header">
            ${logoHtml}
            <h1>${clinicName}</h1>
            ${headerText ? `<p class="header-text">${headerText}</p>` : ''}
          </div>
          ${content.innerHTML}
          ${footerText ? `<p class="footer-text">${footerText}</p>` : ''}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const resetForm = () => {
    setFormData({
      patient_id: '',
      doctor_id: '',
      diagnosis: '',
      notes: '',
      medicines: [{ medicine_name: '', dosage: '', frequency: '', duration: '', instructions: '' }]
    });
  };

  const frequencies = [
    { value: 'once_daily', labelAr: 'مرة يومياً', labelEn: 'Once daily' },
    { value: 'twice_daily', labelAr: 'مرتين يومياً', labelEn: 'Twice daily' },
    { value: 'three_times', labelAr: '3 مرات يومياً', labelEn: '3 times daily' },
    { value: 'four_times', labelAr: '4 مرات يومياً', labelEn: '4 times daily' },
    { value: 'as_needed', labelAr: 'عند الحاجة', labelEn: 'As needed' },
    { value: 'before_meals', labelAr: 'قبل الأكل', labelEn: 'Before meals' },
    { value: 'after_meals', labelAr: 'بعد الأكل', labelEn: 'After meals' },
  ];

  return (
    <div className="space-y-6 animate-fade-in" data-testid="prescriptions-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('prescriptions')}</h1>
          <p className="text-slate-500 dark:text-slate-400">
            {language === 'ar' ? `${prescriptions.length} وصفة طبية` : `${prescriptions.length} prescriptions`}
          </p>
        </div>
        <Button onClick={() => { resetForm(); setDialogOpen(true); }} className="bg-blue-600 hover:bg-blue-700" data-testid="create-prescription-btn">
          <Plus className="w-4 h-4 me-2" />
          {t('createPrescription')}
        </Button>
      </div>

      {/* Prescriptions Table */}
      <Card className="border-slate-200 dark:border-slate-800">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
            </div>
          ) : prescriptions.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>{t('noData')}</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('patientName')}</TableHead>
                  <TableHead>{language === 'ar' ? 'الطبيب' : 'Doctor'}</TableHead>
                  <TableHead>{t('diagnosis')}</TableHead>
                  <TableHead>{t('medicines')}</TableHead>
                  <TableHead>{t('date')}</TableHead>
                  <TableHead className="text-end">{t('actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {prescriptions.map((prescription) => (
                  <TableRow key={prescription.id}>
                    <TableCell className="font-medium">{prescription.patient_name}</TableCell>
                    <TableCell>{prescription.doctor_name}</TableCell>
                    <TableCell>{prescription.diagnosis}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {prescription.medicines?.length || 0} {language === 'ar' ? 'دواء' : 'medicines'}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(prescription.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => viewPrescription(prescription)} data-testid={`view-prescription-${prescription.id}`}>
                          <Eye className="w-4 h-4" />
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

      {/* Create Prescription Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('createPrescription')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('selectPatient')} *</Label>
                <Select value={formData.patient_id} onValueChange={(v) => setFormData({ ...formData, patient_id: v })}>
                  <SelectTrigger data-testid="prescription-patient-select">
                    <SelectValue placeholder={language === 'ar' ? 'اختر المريض' : 'Select patient'} />
                  </SelectTrigger>
                  <SelectContent>
                    {patients.map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t('selectDoctor')} *</Label>
                <Select value={formData.doctor_id} onValueChange={(v) => setFormData({ ...formData, doctor_id: v })}>
                  <SelectTrigger data-testid="prescription-doctor-select">
                    <SelectValue placeholder={language === 'ar' ? 'اختر الطبيب' : 'Select doctor'} />
                  </SelectTrigger>
                  <SelectContent>
                    {doctors.map(d => (
                      <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t('diagnosis')} *</Label>
              <Textarea
                value={formData.diagnosis}
                onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                required
                rows={2}
                data-testid="prescription-diagnosis"
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-lg font-semibold">{t('medicines')}</Label>
                <Button type="button" variant="outline" size="sm" onClick={addMedicine}>
                  <Plus className="w-4 h-4 me-1" />
                  {t('addMedicine')}
                </Button>
              </div>

              {formData.medicines.map((medicine, index) => (
                <Card key={index} className="border-slate-200 dark:border-slate-800">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Pill className="w-4 h-4 text-blue-600" />
                        <span className="font-medium">{language === 'ar' ? `دواء ${index + 1}` : `Medicine ${index + 1}`}</span>
                      </div>
                      {formData.medicines.length > 1 && (
                        <Button type="button" variant="ghost" size="icon" className="text-red-600" onClick={() => removeMedicine(index)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <Input
                        placeholder={t('medicineName')}
                        value={medicine.medicine_name}
                        onChange={(e) => updateMedicine(index, 'medicine_name', e.target.value)}
                      />
                      <Input
                        placeholder={t('dosage')}
                        value={medicine.dosage}
                        onChange={(e) => updateMedicine(index, 'dosage', e.target.value)}
                      />
                      <Select
                        value={medicine.frequency}
                        onValueChange={(v) => updateMedicine(index, 'frequency', v)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={t('frequency')} />
                        </SelectTrigger>
                        <SelectContent>
                          {frequencies.map(f => (
                            <SelectItem key={f.value} value={f.value}>
                              {language === 'ar' ? f.labelAr : f.labelEn}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        placeholder={t('durationDays')}
                        value={medicine.duration}
                        onChange={(e) => updateMedicine(index, 'duration', e.target.value)}
                      />
                      <Input
                        placeholder={t('instructions')}
                        value={medicine.instructions}
                        onChange={(e) => updateMedicine(index, 'instructions', e.target.value)}
                        className="md:col-span-2"
                      />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="space-y-2">
              <Label>{t('notes')}</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={2}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t('cancel')}
              </Button>
              <Button 
                type="submit" 
                className="bg-blue-600 hover:bg-blue-700"
                disabled={!formData.patient_id || !formData.doctor_id || !formData.diagnosis}
                data-testid="save-prescription-btn"
              >
                {t('save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Prescription Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>{language === 'ar' ? 'الوصفة الطبية' : 'Prescription'}</span>
              <Button variant="outline" size="sm" onClick={handlePrint} data-testid="print-prescription-btn">
                <Printer className="w-4 h-4 me-2" />
                {t('printPrescription')}
              </Button>
            </DialogTitle>
          </DialogHeader>
          
          {selectedPrescription && (
            <div ref={printRef}>
              <div className="header">
                <h1>{t('appName')}</h1>
                <p style={{color: '#64748b', marginTop: '5px'}}>{language === 'ar' ? 'نظام إدارة العيادات' : 'Clinic Management System'}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6 p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <div>
                  <p className="text-sm text-slate-500">{t('patientName')}</p>
                  <p className="font-semibold">{selectedPrescription.patient_name}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">{language === 'ar' ? 'الطبيب' : 'Doctor'}</p>
                  <p className="font-semibold">{selectedPrescription.doctor_name}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">{t('date')}</p>
                  <p className="font-semibold">{new Date(selectedPrescription.created_at).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">{t('diagnosis')}</p>
                  <p className="font-semibold">{selectedPrescription.diagnosis}</p>
                </div>
              </div>

              <div className="mb-6">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Pill className="w-5 h-5 text-blue-600" />
                  {t('medicines')}
                </h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('medicineName')}</TableHead>
                      <TableHead>{t('dosage')}</TableHead>
                      <TableHead>{t('frequency')}</TableHead>
                      <TableHead>{t('durationDays')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedPrescription.medicines?.map((med, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{med.medicine_name}</TableCell>
                        <TableCell>{med.dosage}</TableCell>
                        <TableCell>{med.frequency}</TableCell>
                        <TableCell>{med.duration}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {selectedPrescription.notes && (
                <div className="p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
                  <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-1">{t('notes')}</p>
                  <p>{selectedPrescription.notes}</p>
                </div>
              )}

              <div className="signature mt-8 pt-4 border-t">
                <p className="text-sm text-slate-500">{language === 'ar' ? 'توقيع الطبيب' : "Doctor's Signature"}</p>
                <p className="font-semibold mt-2">{selectedPrescription.doctor_name}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PrescriptionsPage;
