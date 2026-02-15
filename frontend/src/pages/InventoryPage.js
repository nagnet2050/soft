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
import { Plus, Search, Edit, Trash2, Package, AlertTriangle, Calendar } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const InventoryPage = () => {
  const { t, language } = useLanguage();
  const [inventory, setInventory] = useState([]);
  const [alerts, setAlerts] = useState({ low_stock: [], expiring_soon: [] });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    quantity: '',
    unit: '',
    min_quantity: '10',
    price: '',
    expiry_date: '',
    supplier: ''
  });

  const categories = [
    { value: 'medicines', labelAr: 'أدوية', labelEn: 'Medicines' },
    { value: 'supplies', labelAr: 'مستلزمات', labelEn: 'Medical Supplies' },
    { value: 'equipment', labelAr: 'أجهزة', labelEn: 'Equipment' },
    { value: 'consumables', labelAr: 'مواد استهلاكية', labelEn: 'Consumables' },
  ];

  const units = [
    { value: 'box', labelAr: 'علبة', labelEn: 'Box' },
    { value: 'piece', labelAr: 'قطعة', labelEn: 'Piece' },
    { value: 'pack', labelAr: 'عبوة', labelEn: 'Pack' },
    { value: 'bottle', labelAr: 'زجاجة', labelEn: 'Bottle' },
    { value: 'tube', labelAr: 'أنبوب', labelEn: 'Tube' },
  ];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [inventoryRes, alertsRes] = await Promise.all([
        axios.get(`${API_URL}/api/inventory`),
        axios.get(`${API_URL}/api/inventory/alerts`)
      ]);
      setInventory(inventoryRes.data);
      setAlerts(alertsRes.data);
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
        quantity: parseInt(formData.quantity),
        min_quantity: parseInt(formData.min_quantity),
        price: parseFloat(formData.price)
      };
      if (selectedItem) {
        await axios.put(`${API_URL}/api/inventory/${selectedItem.id}`, data);
        toast.success(language === 'ar' ? 'تم تحديث الصنف' : 'Item updated');
      } else {
        await axios.post(`${API_URL}/api/inventory`, data);
        toast.success(language === 'ar' ? 'تم إضافة الصنف' : 'Item added');
      }
      fetchData();
      setDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error(t('error'), { description: error.response?.data?.detail });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('confirmDelete'))) return;
    try {
      await axios.delete(`${API_URL}/api/inventory/${id}`);
      toast.success(language === 'ar' ? 'تم حذف الصنف' : 'Item deleted');
      fetchData();
    } catch (error) {
      toast.error(t('error'));
    }
  };

  const handleEdit = (item) => {
    setSelectedItem(item);
    setFormData({
      name: item.name,
      category: item.category,
      quantity: item.quantity.toString(),
      unit: item.unit,
      min_quantity: item.min_quantity.toString(),
      price: item.price.toString(),
      expiry_date: item.expiry_date || '',
      supplier: item.supplier || ''
    });
    setDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      category: '',
      quantity: '',
      unit: '',
      min_quantity: '10',
      price: '',
      expiry_date: '',
      supplier: ''
    });
    setSelectedItem(null);
  };

  const getCategoryLabel = (cat) => {
    const found = categories.find(c => c.value === cat);
    return found ? (language === 'ar' ? found.labelAr : found.labelEn) : cat;
  };

  const getUnitLabel = (unit) => {
    const found = units.find(u => u.value === unit);
    return found ? (language === 'ar' ? found.labelAr : found.labelEn) : unit;
  };

  const filteredInventory = inventory.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const isLowStock = (item) => item.quantity <= item.min_quantity;
  const isExpiringSoon = (item) => {
    if (!item.expiry_date) return false;
    const expiry = new Date(item.expiry_date);
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    return expiry <= thirtyDaysFromNow;
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="inventory-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('inventory')}</h1>
          <p className="text-slate-500 dark:text-slate-400">
            {language === 'ar' ? `${inventory.length} صنف` : `${inventory.length} items`}
          </p>
        </div>
        <Button onClick={() => { resetForm(); setDialogOpen(true); }} className="bg-blue-600 hover:bg-blue-700" data-testid="add-item-btn">
          <Plus className="w-4 h-4 me-2" />
          {t('addItem')}
        </Button>
      </div>

      {/* Alerts */}
      {(alerts.low_stock.length > 0 || alerts.expiring_soon.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {alerts.low_stock.length > 0 && (
            <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2 text-amber-700">
                  <AlertTriangle className="w-5 h-5" />
                  {t('lowStock')} ({alerts.low_stock.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {alerts.low_stock.slice(0, 3).map((item, index) => (
                    <div key={index} className="flex justify-between text-sm">
                      <span>{item.name}</span>
                      <Badge variant="outline" className="bg-amber-100 text-amber-700">
                        {item.quantity} {getUnitLabel(item.unit)}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {alerts.expiring_soon.length > 0 && (
            <Card className="border-red-200 bg-red-50/50 dark:bg-red-950/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2 text-red-700">
                  <Calendar className="w-5 h-5" />
                  {t('expiringSoon')} ({alerts.expiring_soon.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {alerts.expiring_soon.slice(0, 3).map((item, index) => (
                    <div key={index} className="flex justify-between text-sm">
                      <span>{item.name}</span>
                      <Badge variant="outline" className="bg-red-100 text-red-700">
                        {item.expiry_date}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Search & Filter */}
      <Card className="border-slate-200 dark:border-slate-800">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder={language === 'ar' ? 'بحث...' : 'Search...'}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="ps-10"
                data-testid="search-inventory"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder={t('category')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{language === 'ar' ? 'جميع الفئات' : 'All Categories'}</SelectItem>
                {categories.map(cat => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {language === 'ar' ? cat.labelAr : cat.labelEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Inventory Table */}
      <Card className="border-slate-200 dark:border-slate-800">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
            </div>
          ) : filteredInventory.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>{t('noData')}</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('itemName')}</TableHead>
                  <TableHead>{t('category')}</TableHead>
                  <TableHead>{t('quantity')}</TableHead>
                  <TableHead>{t('price')}</TableHead>
                  <TableHead>{t('expiryDate')}</TableHead>
                  <TableHead>{t('status')}</TableHead>
                  <TableHead className="text-end">{t('actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInventory.map((item) => (
                  <TableRow key={item.id} data-testid={`inventory-row-${item.id}`}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                          <Package className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <p>{item.name}</p>
                          {item.supplier && (
                            <p className="text-xs text-slate-500">{item.supplier}</p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{getCategoryLabel(item.category)}</Badge>
                    </TableCell>
                    <TableCell>
                      <span className={isLowStock(item) ? 'text-amber-600 font-semibold' : ''}>
                        {item.quantity} {getUnitLabel(item.unit)}
                      </span>
                    </TableCell>
                    <TableCell>{item.price} {language === 'ar' ? 'ر.س' : 'SAR'}</TableCell>
                    <TableCell>
                      {item.expiry_date ? (
                        <span className={isExpiringSoon(item) ? 'text-red-600 font-semibold' : ''}>
                          {item.expiry_date}
                        </span>
                      ) : '-'}
                    </TableCell>
                    <TableCell>
                      {isLowStock(item) && (
                        <Badge className="bg-amber-100 text-amber-700 border-amber-200">
                          {t('lowStock')}
                        </Badge>
                      )}
                      {isExpiringSoon(item) && (
                        <Badge className="bg-red-100 text-red-700 border-red-200 ms-1">
                          {t('expiringSoon')}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(item)} data-testid={`edit-item-${item.id}`}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-red-600" onClick={() => handleDelete(item.id)} data-testid={`delete-item-${item.id}`}>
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
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedItem ? t('edit') : t('addItem')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <Label>{t('itemName')} *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  data-testid="item-name-input"
                />
              </div>
              <div className="space-y-2">
                <Label>{t('category')} *</Label>
                <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder={language === 'ar' ? 'اختر الفئة' : 'Select category'} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {language === 'ar' ? cat.labelAr : cat.labelEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t('unit')} *</Label>
                <Select value={formData.unit} onValueChange={(v) => setFormData({ ...formData, unit: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder={language === 'ar' ? 'اختر الوحدة' : 'Select unit'} />
                  </SelectTrigger>
                  <SelectContent>
                    {units.map(unit => (
                      <SelectItem key={unit.value} value={unit.value}>
                        {language === 'ar' ? unit.labelAr : unit.labelEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t('quantity')} *</Label>
                <Input
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>{t('minQuantity')}</Label>
                <Input
                  type="number"
                  value={formData.min_quantity}
                  onChange={(e) => setFormData({ ...formData, min_quantity: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>{t('price')} *</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>{t('expiryDate')}</Label>
                <Input
                  type="date"
                  value={formData.expiry_date}
                  onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>{t('supplier')}</Label>
                <Input
                  value={formData.supplier}
                  onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t('cancel')}
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700" data-testid="save-item-btn">
                {t('save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InventoryPage;
