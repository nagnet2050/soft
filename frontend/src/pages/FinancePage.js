import { useState, useEffect } from 'react';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { toast } from 'sonner';
import { Plus, DollarSign, TrendingUp, FileText, CreditCard, Trash2, Check, Receipt } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const FinancePage = () => {
  const { t, language } = useLanguage();
  const [invoices, setInvoices] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    patient_id: '',
    items: [{ description: '', quantity: 1, unit_price: 0, total: 0 }],
    tax: 0,
    discount: 0,
    payment_method: 'cash'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [invoicesRes, patientsRes] = await Promise.all([
        axios.get(`${API_URL}/api/invoices`),
        axios.get(`${API_URL}/api/patients`)
      ]);
      setInvoices(invoicesRes.data);
      setPatients(patientsRes.data);
    } catch (error) {
      toast.error(t('error'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const validItems = formData.items.filter(item => item.description.trim());
      const itemsWithTotals = validItems.map(item => ({
        ...item,
        total: item.quantity * item.unit_price
      }));
      
      await axios.post(`${API_URL}/api/invoices`, {
        ...formData,
        items: itemsWithTotals,
        tax: parseFloat(formData.tax) || 0,
        discount: parseFloat(formData.discount) || 0
      });
      toast.success(language === 'ar' ? 'تم إنشاء الفاتورة' : 'Invoice created');
      fetchData();
      setDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error(t('error'), { description: error.response?.data?.detail });
    }
  };

  const handlePayInvoice = async (id) => {
    try {
      await axios.put(`${API_URL}/api/invoices/${id}/pay`);
      toast.success(language === 'ar' ? 'تم تسجيل الدفع' : 'Payment recorded');
      fetchData();
    } catch (error) {
      toast.error(t('error'));
    }
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { description: '', quantity: 1, unit_price: 0, total: 0 }]
    });
  };

  const updateItem = (index, field, value) => {
    const updated = [...formData.items];
    updated[index][field] = field === 'description' ? value : parseFloat(value) || 0;
    if (field === 'quantity' || field === 'unit_price') {
      updated[index].total = updated[index].quantity * updated[index].unit_price;
    }
    setFormData({ ...formData, items: updated });
  };

  const removeItem = (index) => {
    if (formData.items.length > 1) {
      setFormData({
        ...formData,
        items: formData.items.filter((_, i) => i !== index)
      });
    }
  };

  const resetForm = () => {
    setFormData({
      patient_id: '',
      items: [{ description: '', quantity: 1, unit_price: 0, total: 0 }],
      tax: 0,
      discount: 0,
      payment_method: 'cash'
    });
  };

  const calculateSubtotal = () => {
    return formData.items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    return subtotal + (parseFloat(formData.tax) || 0) - (parseFloat(formData.discount) || 0);
  };

  const filteredInvoices = invoices.filter(inv => {
    if (statusFilter === 'all') return true;
    return inv.status === statusFilter;
  });

  const stats = {
    totalRevenue: invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.total, 0),
    pendingAmount: invoices.filter(i => i.status === 'pending').reduce((sum, i) => sum + i.total, 0),
    totalInvoices: invoices.length,
    paidInvoices: invoices.filter(i => i.status === 'paid').length
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="finance-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('finance')}</h1>
          <p className="text-slate-500 dark:text-slate-400">
            {language === 'ar' ? 'إدارة الفواتير والمدفوعات' : 'Manage invoices and payments'}
          </p>
        </div>
        <Button onClick={() => { resetForm(); setDialogOpen(true); }} className="bg-blue-600 hover:bg-blue-700" data-testid="create-invoice-btn">
          <Plus className="w-4 h-4 me-2" />
          {t('createInvoice')}
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-slate-200 dark:border-slate-800">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{t('totalRevenue')}</p>
                <p className="text-2xl font-bold text-emerald-600">{stats.totalRevenue.toLocaleString()} {language === 'ar' ? 'ر.س' : 'SAR'}</p>
              </div>
              <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{language === 'ar' ? 'مبالغ معلقة' : 'Pending Amount'}</p>
                <p className="text-2xl font-bold text-amber-600">{stats.pendingAmount.toLocaleString()} {language === 'ar' ? 'ر.س' : 'SAR'}</p>
              </div>
              <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{language === 'ar' ? 'إجمالي الفواتير' : 'Total Invoices'}</p>
                <p className="text-2xl font-bold text-blue-600">{stats.totalInvoices}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <FileText className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{language === 'ar' ? 'فواتير مدفوعة' : 'Paid Invoices'}</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.paidInvoices}</p>
              </div>
              <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center">
                <Check className="w-6 h-6 text-slate-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <Card className="border-slate-200 dark:border-slate-800">
        <CardContent className="p-4">
          <div className="flex gap-2">
            {['all', 'pending', 'paid'].map((status) => (
              <Button
                key={status}
                variant={statusFilter === status ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter(status)}
                className={statusFilter === status ? 'bg-blue-600' : ''}
              >
                {status === 'all' && (language === 'ar' ? 'الكل' : 'All')}
                {status === 'pending' && t('pending')}
                {status === 'paid' && t('paid')}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Invoices Table */}
      <Card className="border-slate-200 dark:border-slate-800">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
            </div>
          ) : filteredInvoices.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <Receipt className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>{t('noData')}</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>{t('patientName')}</TableHead>
                  <TableHead>{t('total')}</TableHead>
                  <TableHead>{t('status')}</TableHead>
                  <TableHead>{t('paymentMethod')}</TableHead>
                  <TableHead>{t('date')}</TableHead>
                  <TableHead className="text-end">{t('actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvoices.map((invoice, index) => (
                  <TableRow key={invoice.id} data-testid={`invoice-row-${invoice.id}`}>
                    <TableCell className="font-medium">{index + 1}</TableCell>
                    <TableCell>{invoice.patient_name}</TableCell>
                    <TableCell className="font-semibold">
                      {invoice.total.toLocaleString()} {language === 'ar' ? 'ر.س' : 'SAR'}
                    </TableCell>
                    <TableCell>
                      <Badge className={invoice.status === 'paid' 
                        ? 'bg-emerald-100 text-emerald-700 border-emerald-200' 
                        : 'bg-amber-100 text-amber-700 border-amber-200'
                      }>
                        {invoice.status === 'paid' ? t('paid') : t('pending')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {invoice.payment_method === 'cash' && t('cash')}
                      {invoice.payment_method === 'card' && t('card')}
                      {invoice.payment_method === 'insurance' && t('insurance')}
                      {!invoice.payment_method && '-'}
                    </TableCell>
                    <TableCell>{new Date(invoice.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        {invoice.status === 'pending' && (
                          <Button 
                            size="sm" 
                            className="bg-emerald-600 hover:bg-emerald-700"
                            onClick={() => handlePayInvoice(invoice.id)}
                            data-testid={`pay-invoice-${invoice.id}`}
                          >
                            <CreditCard className="w-3 h-3 me-1" />
                            {t('markAsPaid')}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Invoice Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('createInvoice')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('selectPatient')} *</Label>
                <Select value={formData.patient_id} onValueChange={(v) => setFormData({ ...formData, patient_id: v })}>
                  <SelectTrigger data-testid="invoice-patient-select">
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
                <Label>{t('paymentMethod')}</Label>
                <Select value={formData.payment_method} onValueChange={(v) => setFormData({ ...formData, payment_method: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">{t('cash')}</SelectItem>
                    <SelectItem value="card">{t('card')}</SelectItem>
                    <SelectItem value="insurance">{t('insurance')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Invoice Items */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-lg font-semibold">{t('invoiceItems')}</Label>
                <Button type="button" variant="outline" size="sm" onClick={addItem}>
                  <Plus className="w-4 h-4 me-1" />
                  {language === 'ar' ? 'إضافة بند' : 'Add Item'}
                </Button>
              </div>

              {formData.items.map((item, index) => (
                <div key={index} className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-4">
                    <Input
                      placeholder={t('description')}
                      value={item.description}
                      onChange={(e) => updateItem(index, 'description', e.target.value)}
                    />
                  </div>
                  <div className="col-span-2">
                    <Input
                      type="number"
                      placeholder={t('quantity')}
                      value={item.quantity}
                      onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                    />
                  </div>
                  <div className="col-span-2">
                    <Input
                      type="number"
                      placeholder={t('unitPrice')}
                      value={item.unit_price}
                      onChange={(e) => updateItem(index, 'unit_price', e.target.value)}
                    />
                  </div>
                  <div className="col-span-3">
                    <Input
                      type="number"
                      value={item.quantity * item.unit_price}
                      disabled
                      className="bg-slate-100"
                    />
                  </div>
                  <div className="col-span-1">
                    {formData.items.length > 1 && (
                      <Button type="button" variant="ghost" size="icon" className="text-red-600" onClick={() => removeItem(index)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('tax')}</Label>
                <Input
                  type="number"
                  value={formData.tax}
                  onChange={(e) => setFormData({ ...formData, tax: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>{t('discount')}</Label>
                <Input
                  type="number"
                  value={formData.discount}
                  onChange={(e) => setFormData({ ...formData, discount: e.target.value })}
                />
              </div>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">{t('subtotal')}</span>
                <span>{calculateSubtotal().toLocaleString()} {language === 'ar' ? 'ر.س' : 'SAR'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t('tax')}</span>
                <span>{parseFloat(formData.tax || 0).toLocaleString()} {language === 'ar' ? 'ر.س' : 'SAR'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t('discount')}</span>
                <span>-{parseFloat(formData.discount || 0).toLocaleString()} {language === 'ar' ? 'ر.س' : 'SAR'}</span>
              </div>
              <div className="flex justify-between pt-2 border-t font-bold text-lg">
                <span>{t('total')}</span>
                <span className="text-blue-600">{calculateTotal().toLocaleString()} {language === 'ar' ? 'ر.س' : 'SAR'}</span>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t('cancel')}
              </Button>
              <Button 
                type="submit" 
                className="bg-blue-600 hover:bg-blue-700"
                disabled={!formData.patient_id}
                data-testid="save-invoice-btn"
              >
                {t('save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FinancePage;
