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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { toast } from 'sonner';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  User, 
  Phone, 
  MapPin,
  FileText,
  Upload,
  Eye
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const PatientsPage = () => {
  const { t, language } = useLanguage();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [visits, setVisits] = useState([]);
  const [files, setFiles] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    age: '',
    gender: 'male',
    address: '',
    medical_history: '',
    allergies: '',
    blood_type: '',
    emergency_contact: ''
  });

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/patients`);
      setPatients(response.data);
    } catch (error) {
      toast.error(t('error'));
    } finally {
      setLoading(false);
    }
  };

  const fetchPatientDetails = async (patient) => {
    setSelectedPatient(patient);
    try {
      const [visitsRes, filesRes] = await Promise.all([
        axios.get(`${API_URL}/api/visits?patient_id=${patient.id}`),
        axios.get(`${API_URL}/api/patients/${patient.id}/files`)
      ]);
      setVisits(visitsRes.data);
      setFiles(filesRes.data);
    } catch (error) {
      console.error('Error fetching details:', error);
    }
    setDetailsOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = { ...formData, age: parseInt(formData.age) };
      if (selectedPatient) {
        await axios.put(`${API_URL}/api/patients/${selectedPatient.id}`, data);
        toast.success(language === 'ar' ? 'تم تحديث بيانات المريض' : 'Patient updated successfully');
      } else {
        await axios.post(`${API_URL}/api/patients`, data);
        toast.success(language === 'ar' ? 'تم إضافة المريض' : 'Patient added successfully');
      }
      fetchPatients();
      setDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error(t('error'), { description: error.response?.data?.detail });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('confirmDelete'))) return;
    try {
      await axios.delete(`${API_URL}/api/patients/${id}`);
      toast.success(language === 'ar' ? 'تم حذف المريض' : 'Patient deleted');
      fetchPatients();
    } catch (error) {
      toast.error(t('error'));
    }
  };

  const handleEdit = (patient) => {
    setSelectedPatient(patient);
    setFormData({
      name: patient.name,
      phone: patient.phone,
      age: patient.age.toString(),
      gender: patient.gender,
      address: patient.address || '',
      medical_history: patient.medical_history || '',
      allergies: patient.allergies || '',
      blood_type: patient.blood_type || '',
      emergency_contact: patient.emergency_contact || ''
    });
    setDialogOpen(true);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !selectedPatient) return;

    const formData = new FormData();
    formData.append('file', file);
    
    try {
      await axios.post(`${API_URL}/api/patients/${selectedPatient.id}/files`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(language === 'ar' ? 'تم رفع الملف' : 'File uploaded');
      const filesRes = await axios.get(`${API_URL}/api/patients/${selectedPatient.id}/files`);
      setFiles(filesRes.data);
    } catch (error) {
      toast.error(t('error'));
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      age: '',
      gender: 'male',
      address: '',
      medical_history: '',
      allergies: '',
      blood_type: '',
      emergency_contact: ''
    });
    setSelectedPatient(null);
  };

  const filteredPatients = patients.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.phone.includes(searchTerm)
  );

  const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

  return (
    <div className="space-y-6 animate-fade-in" data-testid="patients-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('patients')}</h1>
          <p className="text-slate-500 dark:text-slate-400">
            {language === 'ar' ? `${patients.length} مريض مسجل` : `${patients.length} registered patients`}
          </p>
        </div>
        <Button onClick={() => { resetForm(); setDialogOpen(true); }} className="bg-blue-600 hover:bg-blue-700" data-testid="add-patient-btn">
          <Plus className="w-4 h-4 me-2" />
          {t('addPatient')}
        </Button>
      </div>

      {/* Search */}
      <Card className="border-slate-200 dark:border-slate-800">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder={language === 'ar' ? 'بحث بالاسم أو رقم الهاتف...' : 'Search by name or phone...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="ps-10"
              data-testid="search-patients"
            />
          </div>
        </CardContent>
      </Card>

      {/* Patients Table */}
      <Card className="border-slate-200 dark:border-slate-800">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
            </div>
          ) : filteredPatients.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <User className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>{t('noData')}</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('patientName')}</TableHead>
                  <TableHead>{t('phone')}</TableHead>
                  <TableHead>{t('address')}</TableHead>
                  <TableHead>{t('age')}</TableHead>
                  <TableHead>{t('gender')}</TableHead>
                  <TableHead>{t('bloodType')}</TableHead>
                  <TableHead className="text-end">{t('actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPatients.map((patient) => (
                  <TableRow key={patient.id} data-testid={`patient-row-${patient.id}`}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <User className="w-5 h-5 text-blue-600" />
                        </div>
                        {patient.name}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-slate-400" />
                        {patient.phone}
                      </div>
                    </TableCell>
                    <TableCell>
                      {patient.address ? (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-slate-400" />
                          <span className="truncate max-w-[150px]">{patient.address}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </TableCell>
                    <TableCell>{patient.age}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {patient.gender === 'male' ? t('male') : t('female')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {patient.blood_type && (
                        <Badge className="bg-red-100 text-red-700 border-red-200">
                          {patient.blood_type}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => fetchPatientDetails(patient)} data-testid={`view-patient-${patient.id}`}>
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(patient)} data-testid={`edit-patient-${patient.id}`}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-red-600 hover:text-red-700" onClick={() => handleDelete(patient.id)} data-testid={`delete-patient-${patient.id}`}>
                          <Trash2 className="w-4 h-4" />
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

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedPatient ? t('editPatient') : t('addPatient')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">{t('patientName')} *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  data-testid="patient-name-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">{t('phone')} *</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                  data-testid="patient-phone-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="age">{t('age')} *</Label>
                <Input
                  id="age"
                  type="number"
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  required
                  data-testid="patient-age-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gender">{t('gender')} *</Label>
                <Select value={formData.gender} onValueChange={(v) => setFormData({ ...formData, gender: v })}>
                  <SelectTrigger data-testid="patient-gender-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">{t('male')}</SelectItem>
                    <SelectItem value="female">{t('female')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="blood_type">{t('bloodType')}</Label>
                <Select value={formData.blood_type} onValueChange={(v) => setFormData({ ...formData, blood_type: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder={language === 'ar' ? 'اختر فصيلة الدم' : 'Select blood type'} />
                  </SelectTrigger>
                  <SelectContent>
                    {bloodTypes.map(type => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="emergency_contact">{t('emergencyContact')}</Label>
                <Input
                  id="emergency_contact"
                  value={formData.emergency_contact}
                  onChange={(e) => setFormData({ ...formData, emergency_contact: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">{t('address')}</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="medical_history">{t('medicalHistory')}</Label>
              <Textarea
                id="medical_history"
                value={formData.medical_history}
                onChange={(e) => setFormData({ ...formData, medical_history: e.target.value })}
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="allergies">{t('allergies')}</Label>
              <Textarea
                id="allergies"
                value={formData.allergies}
                onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
                rows={2}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t('cancel')}
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700" data-testid="save-patient-btn">
                {t('save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Patient Details Dialog */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('patientDetails')}</DialogTitle>
          </DialogHeader>
          {selectedPatient && (
            <div className="space-y-6">
              {/* Patient Info */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t('patientName')}</p>
                  <p className="font-medium">{selectedPatient.name}</p>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t('phone')}</p>
                  <p className="font-medium">{selectedPatient.phone}</p>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t('age')}</p>
                  <p className="font-medium">{selectedPatient.age}</p>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t('bloodType')}</p>
                  <p className="font-medium">{selectedPatient.blood_type || '-'}</p>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg md:col-span-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t('address')}</p>
                  <p className="font-medium flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    {selectedPatient.address || '-'}
                  </p>
                </div>
              </div>

              {selectedPatient.medical_history && (
                <div className="p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
                  <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-1">{t('medicalHistory')}</p>
                  <p className="text-slate-700 dark:text-slate-300">{selectedPatient.medical_history}</p>
                </div>
              )}

              {selectedPatient.allergies && (
                <div className="p-4 bg-red-50 dark:bg-red-950/30 rounded-lg">
                  <p className="text-sm font-medium text-red-700 dark:text-red-400 mb-1">{t('allergies')}</p>
                  <p className="text-slate-700 dark:text-slate-300">{selectedPatient.allergies}</p>
                </div>
              )}

              {/* Visit History */}
              <div>
                <h3 className="font-semibold mb-3">{t('visitHistory')}</h3>
                {visits.length > 0 ? (
                  <div className="space-y-3">
                    {visits.map((visit, index) => (
                      <div key={index} className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg">
                        <div className="flex justify-between items-start mb-2">
                          <p className="font-medium">{visit.chief_complaint}</p>
                          <Badge variant="outline">{visit.visit_date}</Badge>
                        </div>
                        {visit.diagnosis && <p className="text-sm text-slate-600 dark:text-slate-400">{t('diagnosis')}: {visit.diagnosis}</p>}
                        {visit.treatment && <p className="text-sm text-slate-600 dark:text-slate-400">{t('treatment')}: {visit.treatment}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500 dark:text-slate-400 text-center py-4">{t('noData')}</p>
                )}
              </div>

              {/* Medical Files */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">{t('medicalFiles')}</h3>
                  <Label htmlFor="file-upload" className="cursor-pointer">
                    <div className="flex items-center gap-2 text-blue-600 hover:text-blue-700">
                      <Upload className="w-4 h-4" />
                      <span className="text-sm">{language === 'ar' ? 'رفع ملف' : 'Upload File'}</span>
                    </div>
                    <input
                      id="file-upload"
                      type="file"
                      className="hidden"
                      onChange={handleFileUpload}
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    />
                  </Label>
                </div>
                {files.length > 0 ? (
                  <div className="grid grid-cols-2 gap-3">
                    {files.map((file, index) => (
                      <div key={index} className="p-3 border border-slate-200 dark:border-slate-700 rounded-lg flex items-center gap-3">
                        <FileText className="w-8 h-8 text-blue-600" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{file.file_name}</p>
                          <p className="text-xs text-slate-500">{(file.file_size / 1024).toFixed(1)} KB</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500 dark:text-slate-400 text-center py-4">{t('noData')}</p>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PatientsPage;
