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
    const logoHtml = clinicSettings?.logo ? `<img src="${clinicSettings.logo}" alt="Logo" class="logo" />` : '';
    const clinicName = language === 'ar' ? (clinicSettings?.name_ar || 'شفاء فلو') : (clinicSettings?.name || 'ShifaFlow');
    const headerText = clinicSettings?.prescription_header || '';
    const footerText = clinicSettings?.prescription_footer || '';
    const dir = language === 'ar' ? 'rtl' : 'ltr';
    const textAlign = language === 'ar' ? 'right' : 'left';
    const signatureAlign = language === 'ar' ? 'left' : 'right';
    
    // Get patient details
    const patient = patients.find(p => p.id === selectedPrescription?.patient_id);
    const doctor = doctors.find(d => d.id === selectedPrescription?.doctor_id);
    
    // Template styles
    const templateStyles = {
      classic: `
        body { font-family: 'Cairo', 'Times New Roman', serif; background: #fff; color: #1a1a2e; }
        .prescription-container { max-width: 800px; margin: 0 auto; padding: 40px; border: 3px double #1a1a2e; }
        .header { text-align: center; border-bottom: 2px solid #1a1a2e; padding-bottom: 25px; margin-bottom: 25px; }
        .logo { max-height: 90px; margin-bottom: 15px; }
        .clinic-name { font-size: 32px; font-weight: bold; color: #1a1a2e; margin: 10px 0; letter-spacing: 2px; }
        .rx-symbol { font-size: 48px; color: #0066cc; font-weight: bold; margin: 20px 0; font-family: serif; }
        .patient-info { background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 25px; }
        .info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; }
        .info-item label { font-size: 12px; color: #666; display: block; margin-bottom: 3px; }
        .info-item span { font-size: 16px; font-weight: 600; color: #1a1a2e; }
        .medicines-section { margin: 30px 0; }
        .section-title { font-size: 18px; font-weight: bold; color: #0066cc; margin-bottom: 15px; border-bottom: 1px solid #ddd; padding-bottom: 8px; }
        .medicine-table { width: 100%; border-collapse: collapse; }
        .medicine-table th { background: #1a1a2e; color: white; padding: 12px; text-align: ${textAlign}; }
        .medicine-table td { padding: 12px; border-bottom: 1px solid #ddd; }
        .medicine-table tr:hover { background: #f8f9fa; }
        .notes-section { background: #fff3cd; padding: 15px; border-radius: 8px; border-left: 4px solid #ffc107; margin-top: 20px; }
        .signature-section { margin-top: 50px; text-align: ${signatureAlign}; }
        .signature-line { border-top: 2px solid #1a1a2e; width: 200px; margin-top: 60px; display: inline-block; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; font-size: 12px; }
      `,
      modern: `
        body { font-family: 'Cairo', 'Segoe UI', sans-serif; background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%); color: #2d3436; }
        .prescription-container { max-width: 800px; margin: 20px auto; padding: 0; background: white; border-radius: 20px; box-shadow: 0 20px 60px rgba(0,0,0,0.15); overflow: hidden; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 35px; text-align: center; }
        .logo { max-height: 80px; margin-bottom: 15px; background: white; padding: 10px; border-radius: 15px; }
        .clinic-name { font-size: 28px; font-weight: bold; margin: 10px 0; text-shadow: 2px 2px 4px rgba(0,0,0,0.2); }
        .header-subtitle { opacity: 0.9; font-size: 14px; }
        .rx-symbol { font-size: 42px; color: #667eea; font-weight: bold; margin: 25px 0; }
        .content { padding: 35px; }
        .patient-info { background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%); padding: 25px; border-radius: 15px; margin-bottom: 25px; }
        .info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; }
        .info-item { display: flex; align-items: center; gap: 12px; }
        .info-item .icon { width: 40px; height: 40px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: white; }
        .info-item label { font-size: 11px; color: #888; display: block; text-transform: uppercase; letter-spacing: 1px; }
        .info-item span { font-size: 15px; font-weight: 600; color: #2d3436; }
        .medicines-section { margin: 30px 0; }
        .section-title { font-size: 18px; font-weight: bold; color: #667eea; margin-bottom: 20px; display: flex; align-items: center; gap: 10px; }
        .section-title::before { content: '💊'; font-size: 24px; }
        .medicine-table { width: 100%; border-collapse: separate; border-spacing: 0 10px; }
        .medicine-table th { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px; text-align: ${textAlign}; }
        .medicine-table th:first-child { border-radius: ${language === 'ar' ? '0 12px 12px 0' : '12px 0 0 12px'}; }
        .medicine-table th:last-child { border-radius: ${language === 'ar' ? '12px 0 0 12px' : '0 12px 12px 0'}; }
        .medicine-table td { padding: 15px; background: #f8f9fa; }
        .medicine-table tr td:first-child { border-radius: ${language === 'ar' ? '0 10px 10px 0' : '10px 0 0 10px'}; }
        .medicine-table tr td:last-child { border-radius: ${language === 'ar' ? '10px 0 0 10px' : '0 10px 10px 0'}; }
        .notes-section { background: linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%); padding: 20px; border-radius: 15px; margin-top: 25px; }
        .signature-section { margin-top: 50px; text-align: ${signatureAlign}; }
        .signature-line { border-top: 3px solid #667eea; width: 200px; margin-top: 60px; display: inline-block; border-radius: 2px; }
        .footer { text-align: center; margin-top: 30px; padding: 20px; background: #f8f9fa; color: #666; font-size: 12px; }
      `,
      elegant: `
        body { font-family: 'Cairo', 'Georgia', serif; background: #faf9f6; color: #2c3e50; }
        .prescription-container { max-width: 800px; margin: 20px auto; padding: 50px; background: white; border: 1px solid #e8e4df; box-shadow: 0 10px 40px rgba(0,0,0,0.08); }
        .header { text-align: center; border-bottom: 1px solid #d4af37; padding-bottom: 30px; margin-bottom: 30px; position: relative; }
        .header::after { content: ''; position: absolute; bottom: -2px; left: 50%; transform: translateX(-50%); width: 100px; height: 3px; background: linear-gradient(90deg, transparent, #d4af37, transparent); }
        .logo { max-height: 85px; margin-bottom: 15px; }
        .clinic-name { font-size: 30px; font-weight: normal; color: #2c3e50; margin: 10px 0; letter-spacing: 4px; text-transform: uppercase; }
        .header-subtitle { color: #d4af37; font-style: italic; font-size: 14px; }
        .rx-symbol { font-size: 50px; color: #d4af37; font-family: 'Times New Roman', serif; margin: 25px 0; }
        .patient-info { border: 1px solid #e8e4df; padding: 25px; margin-bottom: 30px; position: relative; }
        .patient-info::before { content: 'Patient Information'; position: absolute; top: -12px; ${language === 'ar' ? 'right' : 'left'}: 20px; background: white; padding: 0 10px; color: #d4af37; font-size: 12px; text-transform: uppercase; letter-spacing: 2px; }
        .info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-top: 10px; }
        .info-item label { font-size: 11px; color: #888; display: block; margin-bottom: 5px; text-transform: uppercase; letter-spacing: 1px; }
        .info-item span { font-size: 16px; color: #2c3e50; font-weight: 500; }
        .medicines-section { margin: 35px 0; }
        .section-title { font-size: 14px; font-weight: normal; color: #d4af37; margin-bottom: 20px; text-transform: uppercase; letter-spacing: 3px; border-bottom: 1px solid #e8e4df; padding-bottom: 10px; }
        .medicine-table { width: 100%; border-collapse: collapse; }
        .medicine-table th { background: #2c3e50; color: #d4af37; padding: 15px; text-align: ${textAlign}; font-weight: normal; text-transform: uppercase; letter-spacing: 1px; font-size: 12px; }
        .medicine-table td { padding: 15px; border-bottom: 1px solid #e8e4df; }
        .notes-section { border: 1px solid #d4af37; padding: 20px; margin-top: 25px; position: relative; background: #faf9f6; }
        .notes-section::before { content: '📝 Notes'; position: absolute; top: -12px; ${language === 'ar' ? 'right' : 'left'}: 20px; background: white; padding: 0 10px; color: #d4af37; font-size: 12px; }
        .signature-section { margin-top: 60px; text-align: ${signatureAlign}; }
        .signature-line { border-top: 1px solid #2c3e50; width: 200px; margin-top: 70px; display: inline-block; }
        .signature-label { font-size: 12px; color: #888; margin-top: 10px; text-transform: uppercase; letter-spacing: 2px; }
        .footer { text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid #e8e4df; color: #888; font-size: 11px; letter-spacing: 1px; }
      `,
      minimal: `
        body { font-family: 'Cairo', 'Helvetica', sans-serif; background: #fff; color: #333; }
        .prescription-container { max-width: 800px; margin: 0 auto; padding: 40px; }
        .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
        .header-left { display: flex; align-items: center; gap: 15px; }
        .logo { max-height: 60px; }
        .clinic-name { font-size: 24px; font-weight: 700; color: #333; }
        .header-right { text-align: ${signatureAlign}; }
        .rx-symbol { font-size: 36px; color: #333; font-weight: bold; margin: 20px 0; }
        .patient-info { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 30px; padding: 20px; background: #f5f5f5; }
        .info-item label { font-size: 10px; color: #666; display: block; margin-bottom: 3px; text-transform: uppercase; }
        .info-item span { font-size: 14px; font-weight: 600; }
        .medicines-section { margin: 25px 0; }
        .section-title { font-size: 12px; font-weight: 700; color: #333; margin-bottom: 15px; text-transform: uppercase; letter-spacing: 2px; }
        .medicine-table { width: 100%; border-collapse: collapse; }
        .medicine-table th { background: #333; color: white; padding: 12px; text-align: ${textAlign}; font-size: 11px; text-transform: uppercase; }
        .medicine-table td { padding: 12px; border-bottom: 1px solid #eee; font-size: 14px; }
        .notes-section { background: #f5f5f5; padding: 15px; margin-top: 20px; font-size: 14px; }
        .signature-section { margin-top: 50px; text-align: ${signatureAlign}; }
        .signature-line { border-top: 1px solid #333; width: 180px; margin-top: 50px; display: inline-block; }
        .footer { text-align: center; margin-top: 30px; font-size: 11px; color: #999; }
      `
    };
    
    printWindow.document.write(`
      <html>
        <head>
          <title>${language === 'ar' ? 'وصفة طبية' : 'Prescription'} - ${selectedPrescription?.patient_name}</title>
          <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap" rel="stylesheet">
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { direction: ${dir}; }
            ${templateStyles[selectedTemplate]}
            @media print {
              body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          <div class="prescription-container">
            <div class="header">
              ${selectedTemplate === 'minimal' ? `
                <div class="header-left">
                  ${logoHtml}
                  <div>
                    <div class="clinic-name">${clinicName}</div>
                    ${headerText ? `<div style="font-size:12px;color:#666;">${headerText}</div>` : ''}
                  </div>
                </div>
                <div class="header-right">
                  <div style="font-size:12px;color:#666;">${language === 'ar' ? 'التاريخ' : 'Date'}</div>
                  <div style="font-weight:600;">${new Date(selectedPrescription?.created_at).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US')}</div>
                </div>
              ` : `
                ${logoHtml}
                <div class="clinic-name">${clinicName}</div>
                ${headerText ? `<div class="header-subtitle">${headerText}</div>` : ''}
              `}
            </div>
            
            ${selectedTemplate !== 'minimal' ? `<div class="rx-symbol">℞</div>` : ''}
            
            <div class="${selectedTemplate === 'minimal' ? '' : 'content'}">
              <div class="patient-info">
                <div class="info-grid">
                  <div class="info-item">
                    ${selectedTemplate === 'modern' ? '<div class="icon">👤</div>' : ''}
                    <div>
                      <label>${language === 'ar' ? 'اسم المريض' : 'Patient Name'}</label>
                      <span>${selectedPrescription?.patient_name || '-'}</span>
                    </div>
                  </div>
                  <div class="info-item">
                    ${selectedTemplate === 'modern' ? '<div class="icon">📅</div>' : ''}
                    <div>
                      <label>${language === 'ar' ? 'العمر' : 'Age'}</label>
                      <span>${patient?.age || '-'} ${language === 'ar' ? 'سنة' : 'years'}</span>
                    </div>
                  </div>
                  <div class="info-item">
                    ${selectedTemplate === 'modern' ? '<div class="icon">🩺</div>' : ''}
                    <div>
                      <label>${language === 'ar' ? 'الطبيب المعالج' : 'Doctor'}</label>
                      <span>${selectedPrescription?.doctor_name || '-'}</span>
                    </div>
                  </div>
                  <div class="info-item">
                    ${selectedTemplate === 'modern' ? '<div class="icon">📋</div>' : ''}
                    <div>
                      <label>${language === 'ar' ? 'التشخيص' : 'Diagnosis'}</label>
                      <span>${selectedPrescription?.diagnosis || '-'}</span>
                    </div>
                  </div>
                </div>
              </div>
              
              <div class="medicines-section">
                <div class="section-title">${language === 'ar' ? 'الأدوية الموصوفة' : 'Prescribed Medications'}</div>
                <table class="medicine-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>${language === 'ar' ? 'اسم الدواء' : 'Medicine'}</th>
                      <th>${language === 'ar' ? 'الجرعة' : 'Dosage'}</th>
                      <th>${language === 'ar' ? 'التكرار' : 'Frequency'}</th>
                      <th>${language === 'ar' ? 'المدة' : 'Duration'}</th>
                      <th>${language === 'ar' ? 'التعليمات' : 'Instructions'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${selectedPrescription?.medicines?.map((med, i) => `
                      <tr>
                        <td>${i + 1}</td>
                        <td style="font-weight:600;">${med.medicine_name}</td>
                        <td>${med.dosage || '-'}</td>
                        <td>${med.frequency || '-'}</td>
                        <td>${med.duration || '-'}</td>
                        <td>${med.instructions || '-'}</td>
                      </tr>
                    `).join('') || ''}
                  </tbody>
                </table>
              </div>
              
              ${selectedPrescription?.notes ? `
                <div class="notes-section">
                  <strong>${language === 'ar' ? 'ملاحظات: ' : 'Notes: '}</strong>
                  ${selectedPrescription.notes}
                </div>
              ` : ''}
              
              <div class="signature-section">
                <div class="signature-line"></div>
                <div class="signature-label">${language === 'ar' ? 'توقيع الطبيب' : "Doctor's Signature"}</div>
                <div style="margin-top:5px;font-weight:600;">${selectedPrescription?.doctor_name}</div>
                ${doctor?.specialization ? `<div style="font-size:12px;color:#666;">${doctor.specialization}</div>` : ''}
              </div>
            </div>
            
            ${footerText ? `<div class="footer">${footerText}</div>` : ''}
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 500);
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
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>{language === 'ar' ? 'الوصفة الطبية' : 'Prescription'}</span>
              <div className="flex items-center gap-2">
                <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                  <SelectTrigger className="w-[140px]" data-testid="template-select">
                    <Palette className="w-4 h-4 me-2" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {templates.map(t => (
                      <SelectItem key={t.id} value={t.id}>
                        <span>{t.icon} {language === 'ar' ? t.nameAr : t.nameEn}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="default" size="sm" onClick={handlePrint} className="bg-blue-600 hover:bg-blue-700" data-testid="print-prescription-btn">
                  <Printer className="w-4 h-4 me-2" />
                  {t('printPrescription')}
                </Button>
              </div>
            </DialogTitle>
          </DialogHeader>
          
          {selectedPrescription && (
            <div className="space-y-6">
              {/* Template Preview Cards */}
              <div className="grid grid-cols-4 gap-3">
                {templates.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => setSelectedTemplate(template.id)}
                    className={`p-4 rounded-xl border-2 transition-all text-center ${
                      selectedTemplate === template.id 
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30' 
                        : 'border-slate-200 dark:border-slate-700 hover:border-blue-300'
                    }`}
                    data-testid={`template-${template.id}`}
                  >
                    <span className="text-2xl mb-2 block">{template.icon}</span>
                    <span className="text-sm font-medium">{language === 'ar' ? template.nameAr : template.nameEn}</span>
                  </button>
                ))}
              </div>
              
              {/* Preview */}
              <div ref={printRef} className={`p-6 rounded-xl border-2 ${
                selectedTemplate === 'classic' ? 'border-slate-800 bg-white' :
                selectedTemplate === 'modern' ? 'border-purple-300 bg-gradient-to-br from-purple-50 to-blue-50' :
                selectedTemplate === 'elegant' ? 'border-amber-300 bg-amber-50/30' :
                'border-slate-300 bg-slate-50'
              }`}>
                {/* Header Preview */}
                <div className={`text-center pb-4 mb-4 ${
                  selectedTemplate === 'classic' ? 'border-b-2 border-slate-800' :
                  selectedTemplate === 'modern' ? 'bg-gradient-to-r from-purple-500 to-blue-500 -mx-6 -mt-6 p-6 text-white rounded-t-lg' :
                  selectedTemplate === 'elegant' ? 'border-b border-amber-400' :
                  'border-b-2 border-slate-800'
                }`}>
                  {clinicSettings?.logo && (
                    <img src={clinicSettings.logo} alt="Logo" className={`h-16 mx-auto mb-3 ${selectedTemplate === 'modern' ? 'bg-white p-2 rounded-lg' : ''}`} />
                  )}
                  <h2 className={`text-xl font-bold ${
                    selectedTemplate === 'elegant' ? 'tracking-widest uppercase' : ''
                  }`}>
                    {language === 'ar' ? (clinicSettings?.name_ar || 'شفاء فلو') : (clinicSettings?.name || 'ShifaFlow')}
                  </h2>
                  {clinicSettings?.prescription_header && (
                    <p className={`text-sm mt-1 ${selectedTemplate === 'modern' ? 'text-white/80' : 'text-slate-500'}`}>
                      {clinicSettings.prescription_header}
                    </p>
                  )}
                </div>

                {/* Rx Symbol */}
                {selectedTemplate !== 'minimal' && (
                  <div className={`text-4xl font-bold text-center my-4 ${
                    selectedTemplate === 'classic' ? 'text-blue-600' :
                    selectedTemplate === 'modern' ? 'text-purple-500' :
                    'text-amber-500'
                  }`}>℞</div>
                )}

                {/* Patient Info */}
                <div className={`p-4 rounded-lg mb-4 ${
                  selectedTemplate === 'classic' ? 'bg-slate-100' :
                  selectedTemplate === 'modern' ? 'bg-white/60 backdrop-blur' :
                  selectedTemplate === 'elegant' ? 'border border-amber-200' :
                  'bg-slate-100'
                }`}>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide">{language === 'ar' ? 'اسم المريض' : 'Patient'}</p>
                      <p className="font-semibold">{selectedPrescription.patient_name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide">{language === 'ar' ? 'الطبيب' : 'Doctor'}</p>
                      <p className="font-semibold">{selectedPrescription.doctor_name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide">{t('date')}</p>
                      <p className="font-semibold">{new Date(selectedPrescription.created_at).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US')}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide">{t('diagnosis')}</p>
                      <p className="font-semibold">{selectedPrescription.diagnosis}</p>
                    </div>
                  </div>
                </div>

                {/* Medicines */}
                <div className="mb-4">
                  <h3 className={`font-semibold mb-3 flex items-center gap-2 ${
                    selectedTemplate === 'modern' ? 'text-purple-600' :
                    selectedTemplate === 'elegant' ? 'text-amber-600 uppercase tracking-widest text-sm' :
                    'text-blue-600'
                  }`}>
                    <Pill className="w-5 h-5" />
                    {language === 'ar' ? 'الأدوية الموصوفة' : 'Prescribed Medications'}
                  </h3>
                  <div className="overflow-hidden rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow className={
                          selectedTemplate === 'classic' ? 'bg-slate-800 text-white' :
                          selectedTemplate === 'modern' ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white' :
                          selectedTemplate === 'elegant' ? 'bg-slate-800' :
                          'bg-slate-800'
                        }>
                          <TableHead className="text-white">#</TableHead>
                          <TableHead className="text-white">{t('medicineName')}</TableHead>
                          <TableHead className="text-white">{t('dosage')}</TableHead>
                          <TableHead className="text-white">{t('frequency')}</TableHead>
                          <TableHead className="text-white">{t('durationDays')}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedPrescription.medicines?.map((med, index) => (
                          <TableRow key={index} className="bg-white">
                            <TableCell>{index + 1}</TableCell>
                            <TableCell className="font-medium">{med.medicine_name}</TableCell>
                            <TableCell>{med.dosage || '-'}</TableCell>
                            <TableCell>{med.frequency || '-'}</TableCell>
                            <TableCell>{med.duration || '-'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {selectedPrescription.notes && (
                  <div className={`p-4 rounded-lg ${
                    selectedTemplate === 'classic' ? 'bg-yellow-50 border-l-4 border-yellow-400' :
                    selectedTemplate === 'modern' ? 'bg-gradient-to-r from-orange-100 to-yellow-100' :
                    selectedTemplate === 'elegant' ? 'border border-amber-300 bg-amber-50/50' :
                    'bg-slate-100'
                  }`}>
                    <p className="text-sm font-medium mb-1">{t('notes')}</p>
                    <p>{selectedPrescription.notes}</p>
                  </div>
                )}

                {/* Signature */}
                <div className={`mt-8 pt-4 ${language === 'ar' ? 'text-left' : 'text-right'}`}>
                  <div className={`inline-block border-t-2 pt-2 min-w-[150px] ${
                    selectedTemplate === 'modern' ? 'border-purple-500' :
                    selectedTemplate === 'elegant' ? 'border-slate-800' :
                    'border-slate-800'
                  }`}>
                    <p className="text-xs text-slate-500 uppercase tracking-wide">{language === 'ar' ? 'توقيع الطبيب' : "Doctor's Signature"}</p>
                    <p className="font-semibold mt-1">{selectedPrescription.doctor_name}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PrescriptionsPage;
