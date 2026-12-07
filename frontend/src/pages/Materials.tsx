import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Boxes,
  History,
  Layers,
  PackageOpen,
  Plus,
  Printer,
  Trash2,
  TrendingDown
} from 'lucide-react';
import api, { openBlob } from '../api';
import { dateText, errorMessage } from '../lib/format';
import { calculateBundleTotal, piecesToDozens, round2 } from '../lib/calculations';
import type { MaterialItem, OrderRef } from '../types/erp';
import { SplitText } from '../components/reactbits';
import {
  ConfirmDialog,
  DataTable,
  FormDialog,
  StatCard,
  StatusBadge,
  useToast,
  type DataColumn
} from '../components/erp';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';

type MaterialTab = 'stock' | 'bundles' | 'history' | 'usage';

export default function Materials() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [tab, setTab] = useState<MaterialTab>('stock');
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [ledger, setLedger] = useState<any[]>([]);
  const [orders, setOrders] = useState<OrderRef[]>([]);
  const [usageReport, setUsageReport] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Dialog states
  const [addMaterialOpen, setAddMaterialOpen] = useState(false);
  const [receiveBundleOpen, setReceiveBundleOpen] = useState(false);
  const [usageModalOpen, setUsageModalOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ type: 'material' | 'receipt'; item: any } | null>(null);
  const [busy, setBusy] = useState(false);

  // Add Material Form
  const [matForm, setMatForm] = useState({
    name: '',
    category: 'fabric' as MaterialItem['category'],
    unit: 'pieces',
    onHand: '',
    minStock: '100',
    notes: ''
  });

  // Receive Dollar Bundle Form
  const [bundleForm, setBundleForm] = useState({
    order: '',
    material: '',
    bundleId: '',
    receiptDate: new Date().toISOString().slice(0, 10),
    challanNumber: '',
    colour: 'Assorted',
    bundles: '10',
    piecesPerBundle: '60',
    wastage: '0',
    notes: '',
    confirmNow: true
  });

  // Usage / Wastage Form
  const [usageForm, setUsageForm] = useState({
    material: '',
    type: 'consumption' as 'consumption' | 'wastage' | 'damage' | 'return',
    quantity: '',
    order: '',
    notes: ''
  });

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [balRes, rcvRes, invRes, ordRes, repRes] = await Promise.all([
        api.get('/inventory/balances'),
        api.get('/receipts', { params: { limit: 100 } }),
        api.get('/inventory', { params: { limit: 100 } }),
        api.get('/orders', { params: { limit: 100 } }),
        api.get('/reports')
      ]);
      const mats: MaterialItem[] = balRes.data.items || [];
      const ords: OrderRef[] = (ordRes.data.items || []).filter((o: OrderRef) => o.status !== 'Cancelled');
      setMaterials(mats);
      setReceipts(rcvRes.data.items || []);
      setLedger(invRes.data.items || []);
      setOrders(ords);
      setUsageReport(repRes.data.materialUsage || []);

      if (!bundleForm.material && mats.length) {
        const fabricMat = mats.find((m) => m.category === 'fabric') || mats[0];
        setBundleForm((f) => ({ ...f, material: fabricMat._id }));
      }
      if (!usageForm.material && mats.length) {
        setUsageForm((f) => ({ ...f, material: mats[0]._id }));
      }
      const eligibleOrders = ords.filter((o) => o.status !== 'Draft');
      if (!bundleForm.order && eligibleOrders.length) {
        setBundleForm((f) => ({ ...f, order: eligibleOrders[0]._id }));
      }
    } catch (err) {
      setError(errorMessage(err, 'Failed to load materials data'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    const action = searchParams.get('action');
    if (action === 'receive') {
      setReceiveBundleOpen(true);
      setSearchParams({}, { replace: true });
    } else if (action === 'add') {
      setAddMaterialOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const bundleCalc = useMemo(
    () => calculateBundleTotal(Number(bundleForm.bundles || 0), Number(bundleForm.piecesPerBundle || 0)),
    [bundleForm.bundles, bundleForm.piecesPerBundle]
  );

  const stockStats = useMemo(() => {
    const fabricPieces = materials
      .filter((m) => m.category === 'fabric')
      .reduce((s, m) => s + Number(m.available ?? m.onHand ?? 0), 0);
    const elasticStock = materials
      .filter((m) => m.category === 'elastic')
      .reduce((s, m) => s + Number(m.available ?? m.onHand ?? 0), 0);
    const labelsStock = materials
      .filter((m) => m.category === 'labels')
      .reduce((s, m) => s + Number(m.available ?? m.onHand ?? 0), 0);
    const lowStockList = materials.filter((m) => Number(m.onHand) <= Number(m.minStock));
    const totalBundles = receipts.reduce(
      (sum, r) => sum + (r.items || []).reduce((s: number, it: any) => s + Number(it.bundles || 0), 0),
      0
    );
    const totalWastage = usageReport.reduce((s, u) => s + Number(u.wastage || 0), 0);
    return { fabricPieces, elasticStock, labelsStock, lowStockList, totalBundles, totalWastage };
  }, [materials, receipts, usageReport]);

  const handleAddMaterial = async (e: FormEvent) => {
    e.preventDefault();
    if (!matForm.name.trim()) {
      toast.error('Validation error', 'Material name is required.');
      return;
    }
    setBusy(true);
    try {
      await api.post('/materials', {
        ...matForm,
        onHand: Number(matForm.onHand || 0),
        minStock: Number(matForm.minStock || 0)
      });
      toast.success('Material added', `${matForm.name} saved to stock.`);
      setAddMaterialOpen(false);
      setMatForm({ name: '', category: 'fabric', unit: 'pieces', onHand: '', minStock: '100', notes: '' });
      await loadAll();
    } catch (err) {
      toast.error('Failed to add material', errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReceiveBundle = async (e: FormEvent) => {
    e.preventDefault();
    if (!bundleForm.order) {
      toast.error('Order required', 'Select a confirmed order to link this Dollar cut bundle receipt.');
      return;
    }
    if (!bundleForm.material) {
      toast.error('Material required', 'Select the cut fabric material item.');
      return;
    }
    if (bundleCalc.totalPieces <= 0) {
      toast.error('Invalid quantity', 'Bundles × Pieces per bundle must be greater than zero.');
      return;
    }
    setBusy(true);
    try {
      const created = await api.post('/receipts', {
        order: bundleForm.order,
        receiptDate: bundleForm.receiptDate,
        source: 'Dollar Cutting Section',
        challanNumber: bundleForm.challanNumber,
        notes: bundleForm.notes,
        items: [
          {
            material: bundleForm.material,
            bundleId: bundleForm.bundleId || bundleForm.challanNumber || undefined,
            colour: bundleForm.colour,
            bundles: bundleCalc.bundles,
            piecesPerBundle: bundleCalc.piecesPerBundle,
            totalPieces: bundleCalc.totalPieces,
            quantity: bundleCalc.totalPieces,
            wastage: Number(bundleForm.wastage || 0),
            unit: 'pieces'
          }
        ]
      });

      if (bundleForm.confirmNow && created.data?._id) {
        await api.post(`/receipts/${created.data._id}/confirm`);
      }

      if (Number(bundleForm.wastage || 0) > 0) {
        await api.post('/inventory/adjust', {
          material: bundleForm.material,
          type: 'wastage',
          quantity: Number(bundleForm.wastage),
          order: bundleForm.order,
          notes: `Bundle wastage (${bundleForm.bundleId || created.data?.receiptNumber})`
        });
      }

      toast.success(
        'Bundle receipt recorded',
        `${bundleCalc.bundles} bundles (${bundleCalc.totalPieces.toLocaleString()} pcs) received from Dollar.`
      );
      setReceiveBundleOpen(false);
      await loadAll();
    } catch (err) {
      toast.error('Receipt failed', errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRecordUsage = async (e: FormEvent) => {
    e.preventDefault();
    if (!usageForm.material || Number(usageForm.quantity) <= 0) {
      toast.error('Invalid input', 'Select a material and enter a positive quantity.');
      return;
    }
    setBusy(true);
    try {
      await api.post('/inventory/adjust', {
        material: usageForm.material,
        type: usageForm.type,
        quantity: Number(usageForm.quantity),
        order: usageForm.order || undefined,
        notes: usageForm.notes || `Recorded ${usageForm.type}`
      });
      toast.success('Stock updated', `Recorded ${usageForm.quantity} units (${usageForm.type}).`);
      setUsageModalOpen(false);
      setUsageForm((f) => ({ ...f, quantity: '', notes: '' }));
      await loadAll();
    } catch (err) {
      toast.error('Update failed', errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setBusy(true);
    try {
      if (confirmDelete.type === 'material') {
        await api.delete(`/materials/${confirmDelete.item._id}`);
      } else {
        await api.delete(`/receipts/${confirmDelete.item._id}`);
      }
      toast.success('Record deleted');
      setConfirmDelete(null);
      await loadAll();
    } catch (err) {
      toast.error('Delete failed', errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const stockColumns: DataColumn<MaterialItem>[] = [
    {
      key: 'name',
      header: 'Material',
      render: (m) => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">{m.name}</p>
          <p className="text-[10px] font-mono text-slate-400">{m.code}</p>
        </div>
      )
    },
    {
      key: 'category',
      header: 'Category',
      render: (m) => <StatusBadge status={m.category} tone={m.category === 'fabric' ? 'navy' : 'slate'} />
    },
    {
      key: 'onHand',
      header: 'On Hand',
      align: 'right',
      render: (m) => (
        <span className="font-mono font-semibold num-tabular">
          {Number(m.onHand).toLocaleString()} {m.unit}
        </span>
      )
    },
    {
      key: 'allocated',
      header: 'Allocated',
      align: 'right',
      render: (m) => <span className="font-mono text-slate-500 num-tabular">{Number(m.allocated).toLocaleString()}</span>
    },
    {
      key: 'available',
      header: 'Available Balance',
      align: 'right',
      render: (m) => (
        <span className="font-mono font-bold text-slate-900 dark:text-white num-tabular">
          {Number(m.available ?? m.onHand - m.allocated).toLocaleString()} {m.unit}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Stock Alert',
      render: (m) =>
        Number(m.onHand) <= Number(m.minStock) ? (
          <StatusBadge status="low" label={`Low (Min ${m.minStock})`} />
        ) : (
          <StatusBadge status="active" label="Healthy" />
        )
    },
    {
      key: 'actions',
      header: 'Actions',
      sortable: false,
      align: 'right',
      render: (m) => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setUsageForm((f) => ({ ...f, material: m._id, type: 'consumption' }));
              setUsageModalOpen(true);
            }}
          >
            Usage / Waste
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setConfirmDelete({ type: 'material', item: m })}
            title="Delete material"
          >
            <Trash2 size={14} className="text-rose-500" />
          </Button>
        </div>
      )
    }
  ];

  const bundleRows = useMemo(() => {
    return receipts.flatMap((r) =>
      (r.items || []).map((it: any, idx: number) => {
        const bundles = Number(it.bundles || 0);
        const ppb = Number(it.piecesPerBundle || 0);
        const totalPcs = Number(it.totalPieces) || (bundles && ppb ? bundles * ppb : Number(it.quantity || 0));
        return {
          _id: `${r._id}-${idx}`,
          receiptId: r._id,
          receiptNumber: r.receiptNumber,
          bundleId: it.bundleId || r.challanNumber || r.receiptNumber,
          date: r.receiptDate,
          source: r.source || 'Dollar Cutting',
          orderNumber: r.order?.orderNumber || '—',
          materialName: it.material?.name || 'Cut Fabric',
          colour: it.colour || '—',
          bundles,
          piecesPerBundle: ppb,
          totalPieces: totalPcs,
          wastage: Number(it.wastage || 0),
          status: r.status,
          rawReceipt: r
        };
      })
    );
  }, [receipts]);

  const bundleColumns: DataColumn<any>[] = [
    {
      key: 'bundleId',
      header: 'Bundle / GRN ID',
      render: (row) => (
        <div>
          <p className="font-mono font-bold text-slate-900 dark:text-white">{row.bundleId}</p>
          <p className="text-[10px] text-slate-400">{row.receiptNumber} · {row.source}</p>
        </div>
      )
    },
    {
      key: 'date',
      header: 'Date',
      render: (row) => dateText(row.date)
    },
    {
      key: 'orderNumber',
      header: 'Order / Material',
      render: (row) => (
        <div>
          <p className="font-semibold">{row.materialName}</p>
          <p className="text-[10px] text-slate-400">Order: {row.orderNumber} · {row.colour}</p>
        </div>
      )
    },
    {
      key: 'bundles',
      header: 'Bundles × Pcs',
      align: 'right',
      render: (row) => (
        <span className="font-mono num-tabular">
          {row.bundles} × {row.piecesPerBundle || '—'}
        </span>
      )
    },
    {
      key: 'totalPieces',
      header: 'Total Fabric Pcs',
      align: 'right',
      render: (row) => (
        <div className="text-right font-mono num-tabular">
          <p className="font-bold text-slate-900 dark:text-white">{row.totalPieces.toLocaleString()} pcs</p>
          <p className="text-[10px] text-slate-400">{round2(piecesToDozens(row.totalPieces))} dz</p>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'actions',
      header: 'Actions',
      sortable: false,
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1">
          {row.status === 'draft' && (
            <Button
              size="sm"
              onClick={async () => {
                try {
                  await api.post(`/receipts/${row.receiptId}/confirm`);
                  toast.success('Bundle confirmed & stocked');
                  await loadAll();
                } catch (err) {
                  toast.error('Confirm failed', errorMessage(err));
                }
              }}
            >
              Confirm
            </Button>
          )}
          <Button
            size="icon"
            variant="outline"
            onClick={() => openBlob(`/receipts/${row.receiptId}/print`)}
            title="Print GRN"
          >
            <Printer size={13} />
          </Button>
        </div>
      )
    }
  ];

  const historyColumns: DataColumn<any>[] = [
    { key: 'txnNumber', header: 'Txn #', render: (r) => <span className="font-mono font-bold">{r.txnNumber}</span> },
    { key: 'createdAt', header: 'Date', render: (r) => dateText(r.createdAt) },
    { key: 'type', header: 'Movement', render: (r) => <StatusBadge status={r.type} /> },
    { key: 'material', header: 'Material', render: (r) => r.material?.name || '—' },
    {
      key: 'quantity',
      header: 'Quantity',
      align: 'right',
      render: (r) => (
        <span className={`font-mono font-bold num-tabular ${r.quantity < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
          {r.quantity > 0 ? `+${r.quantity}` : r.quantity} {r.unit}
        </span>
      )
    },
    { key: 'notes', header: 'Notes', render: (r) => r.notes || '—' }
  ];

  const usageColumns: DataColumn<any>[] = [
    { key: 'name', header: 'Material', render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'category', header: 'Category', render: (r) => <StatusBadge status={r.category} /> },
    { key: 'received', header: 'Received', align: 'right', render: (r) => `${r.received} ${r.unit}` },
    { key: 'consumed', header: 'Used / Consumed', align: 'right', render: (r) => `${r.consumed} ${r.unit}` },
    {
      key: 'wastage',
      header: 'Wastage',
      align: 'right',
      render: (r) => <span className="font-semibold text-rose-600">{r.wastage} {r.unit}</span>
    },
    {
      key: 'onHand',
      header: 'Available Balance',
      align: 'right',
      render: (r) => <span className="font-bold">{r.onHand} {r.unit}</span>
    }
  ];

  const confirmedOrders = orders.filter((o) => o.status !== 'Draft');

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <SplitText
            text="Materials & Dollar Cut Bundles"
            as="h2"
            className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white"
          />
          <p className="mt-0.5 text-xs text-slate-500">
            Receive pre-cut trunks fabric bundles from Dollar’s cutting section and track elastic, labels, usage & wastage.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setUsageModalOpen(true)}>
            <TrendingDown size={14} />
            <span>Record Usage / Wastage</span>
          </Button>
          <Button variant="navy" size="sm" onClick={() => setAddMaterialOpen(true)}>
            <Plus size={14} />
            <span>Add Material</span>
          </Button>
          <Button size="sm" onClick={() => setReceiveBundleOpen(true)}>
            <PackageOpen size={14} />
            <span>Receive Dollar Bundle</span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">{error}</div>
      )}

      {/* Stock Alert Banner */}
      {stockStats.lowStockList.length > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle size={16} className="text-[#E67E35] shrink-0" />
            <span>
              <strong>Stock Alert ({stockStats.lowStockList.length}):</strong>{' '}
              {stockStats.lowStockList.map((m) => `${m.name} (${m.onHand} ${m.unit})`).join(' · ')}
            </span>
          </div>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Dollar Bundles Received"
          numericValue={stockStats.totalBundles}
          subvalue="Cut fabric bundles inward"
          icon={Boxes}
          tone="navy"
          badge="Dollar"
        />
        <StatCard
          title="Available Cut Fabric"
          numericValue={stockStats.fabricPieces}
          suffix=" pcs"
          subvalue={`${round2(piecesToDozens(stockStats.fabricPieces))} dozens available`}
          icon={Layers}
          tone="orange"
        />
        <StatCard
          title="Elastic & Labels Stock"
          numericValue={stockStats.elasticStock + stockStats.labelsStock}
          subvalue={`Elastic: ${stockStats.elasticStock} · Labels: ${stockStats.labelsStock}`}
          icon={PackageOpen}
          tone="blue"
        />
        <StatCard
          title="Total Recorded Wastage"
          numericValue={stockStats.totalWastage}
          subvalue={`${stockStats.lowStockList.length} low-stock alerts`}
          icon={AlertTriangle}
          tone={stockStats.lowStockList.length > 0 ? 'amber' : 'green'}
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-2 dark:border-slate-800">
        {[
          { id: 'stock', label: 'Current Stock Balances', icon: Layers },
          { id: 'bundles', label: `Dollar Cut Bundles (${bundleRows.length})`, icon: Boxes },
          { id: 'history', label: `Material History (${ledger.length})`, icon: History },
          { id: 'usage', label: 'Material Usage & Wastage Report', icon: TrendingDown }
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as MaterialTab)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === t.id
                ? 'bg-[#142235] text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <t.icon size={13} />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Active Tab Content */}
      <Card>
        <CardContent className="pt-4">
          {tab === 'stock' && (
            <DataTable
              columns={stockColumns}
              data={materials}
              loading={loading}
              exportFilename="patex-material-stock"
              searchPlaceholder="Search fabric, elastic, labels…"
            />
          )}
          {tab === 'bundles' && (
            <DataTable
              columns={bundleColumns}
              data={bundleRows}
              loading={loading}
              exportFilename="patex-dollar-bundles"
              searchPlaceholder="Search bundle ID, GRN, colour…"
            />
          )}
          {tab === 'history' && (
            <DataTable
              columns={historyColumns}
              data={ledger}
              loading={loading}
              exportFilename="patex-material-history"
              searchPlaceholder="Search transaction # or material…"
            />
          )}
          {tab === 'usage' && (
            <DataTable
              columns={usageColumns}
              data={usageReport}
              loading={loading}
              exportFilename="patex-material-usage-report"
              showPrint
            />
          )}
        </CardContent>
      </Card>

      {/* Add Material Dialog */}
      <FormDialog
        open={addMaterialOpen}
        onClose={() => setAddMaterialOpen(false)}
        title="Add Material Item"
        subtitle="Track Dollar cut fabric, waistband elastic, brand labels, or packing bags."
      >
        <form onSubmit={handleAddMaterial} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label>Material Name *</label>
              <input
                required
                placeholder="e.g. 32mm Dollar Elastic Roll"
                value={matForm.name}
                onChange={(e) => setMatForm({ ...matForm, name: e.target.value })}
              />
            </div>
            <div>
              <label>Category *</label>
              <select
                value={matForm.category}
                onChange={(e) => setMatForm({ ...matForm, category: e.target.value as any })}
              >
                <option value="fabric">Cut Fabric (Dollar)</option>
                <option value="elastic">Elastic</option>
                <option value="labels">Labels / Tags</option>
                <option value="packing">Packing Bags / Boxes</option>
                <option value="other">Other Consumable</option>
              </select>
            </div>
            <div>
              <label>Unit *</label>
              <select value={matForm.unit} onChange={(e) => setMatForm({ ...matForm, unit: e.target.value })}>
                <option value="pieces">pieces</option>
                <option value="bundles">bundles</option>
                <option value="rolls">rolls</option>
                <option value="metres">metres</option>
                <option value="kilograms">kilograms</option>
                <option value="packets">packets</option>
              </select>
            </div>
            <div>
              <label>Opening Stock</label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="0"
                value={matForm.onHand}
                onChange={(e) => setMatForm({ ...matForm, onHand: e.target.value })}
              />
            </div>
            <div>
              <label>Low Stock Alert Threshold</label>
              <input
                type="number"
                min="0"
                step="any"
                value={matForm.minStock}
                onChange={(e) => setMatForm({ ...matForm, minStock: e.target.value })}
              />
            </div>
            <div>
              <label>Notes</label>
              <input
                placeholder="Optional specification"
                value={matForm.notes}
                onChange={(e) => setMatForm({ ...matForm, notes: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <Button variant="outline" onClick={() => setAddMaterialOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Saving…' : 'Save Material'}
            </Button>
          </div>
        </form>
      </FormDialog>

      {/* Receive Dollar Cut Bundle Dialog */}
      <FormDialog
        open={receiveBundleOpen}
        onClose={() => setReceiveBundleOpen(false)}
        title="Receive Cut Fabric Bundles (Dollar)"
        subtitle="Record already-cut trunks fabric bundles arriving from Dollar’s cutting section."
      >
        <form onSubmit={handleReceiveBundle} className="space-y-4">
          {confirmedOrders.length === 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              Create and confirm a Trunks Order first on the Orders page so inward Dollar bundles map cleanly to production.
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label>Target Trunks Order *</label>
              <select
                required
                value={bundleForm.order}
                onChange={(e) => setBundleForm({ ...bundleForm, order: e.target.value })}
              >
                <option value="">Select confirmed order…</option>
                {confirmedOrders.map((o) => (
                  <option key={o._id} value={o._id}>
                    {o.orderNumber} · {o.company?.name || 'Dollar'} ({o.quantities?.orderedPieces || 0} pcs)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Cut Fabric Stock Item *</label>
              <select
                required
                value={bundleForm.material}
                onChange={(e) => setBundleForm({ ...bundleForm, material: e.target.value })}
              >
                <option value="">Select material…</option>
                {materials.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} ({m.category})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Bundle ID / Reference</label>
              <input
                placeholder="e.g. DLR-BND-104"
                value={bundleForm.bundleId}
                onChange={(e) => setBundleForm({ ...bundleForm, bundleId: e.target.value })}
              />
            </div>
            <div>
              <label>Receipt Date *</label>
              <input
                type="date"
                required
                value={bundleForm.receiptDate}
                onChange={(e) => setBundleForm({ ...bundleForm, receiptDate: e.target.value })}
              />
            </div>
            <div>
              <label>Number of Bundles *</label>
              <input
                type="number"
                min="1"
                required
                value={bundleForm.bundles}
                onChange={(e) => setBundleForm({ ...bundleForm, bundles: e.target.value })}
              />
            </div>
            <div>
              <label>Pieces per Bundle *</label>
              <input
                type="number"
                min="1"
                required
                value={bundleForm.piecesPerBundle}
                onChange={(e) => setBundleForm({ ...bundleForm, piecesPerBundle: e.target.value })}
              />
            </div>
            <div>
              <label>Colour / Shade</label>
              <input
                value={bundleForm.colour}
                onChange={(e) => setBundleForm({ ...bundleForm, colour: e.target.value })}
              />
            </div>
            <div>
              <label>Initial Wastage / Damaged Pcs</label>
              <input
                type="number"
                min="0"
                value={bundleForm.wastage}
                onChange={(e) => setBundleForm({ ...bundleForm, wastage: e.target.value })}
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#FDCEAC] bg-[#FFF5EE] p-3 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[#9A420C]">Auto-Calculated Bundle Volume:</span>
            <span className="font-mono font-bold text-[#142235]">
              {bundleCalc.totalPieces.toLocaleString()} pieces ({bundleCalc.totalDozens} dozens)
            </span>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="!mb-0 flex items-center gap-2 !normal-case !text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                className="!w-auto"
                checked={bundleForm.confirmNow}
                onChange={(e) => setBundleForm({ ...bundleForm, confirmNow: e.target.checked })}
              />
              Confirm immediately & add to available fabric stock
            </label>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setReceiveBundleOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? 'Saving…' : 'Record Bundle Receipt'}
              </Button>
            </div>
          </div>
        </form>
      </FormDialog>

      {/* Usage & Wastage Dialog */}
      <FormDialog
        open={usageModalOpen}
        onClose={() => setUsageModalOpen(false)}
        title="Record Material Usage or Wastage"
        subtitle="Deduct elastic, labels, packing consumables, or fabric wastage from stock."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleRecordUsage} className="space-y-4">
          <div>
            <label>Material *</label>
            <select
              required
              value={usageForm.material}
              onChange={(e) => setUsageForm({ ...usageForm, material: e.target.value })}
            >
              <option value="">Select material…</option>
              {materials.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name} (On hand: {m.onHand} {m.unit})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label>Entry Type *</label>
              <select
                value={usageForm.type}
                onChange={(e) => setUsageForm({ ...usageForm, type: e.target.value as any })}
              >
                <option value="consumption">Material Usage</option>
                <option value="wastage">Wastage</option>
                <option value="damage">Damaged</option>
                <option value="return">Unused Return (+)</option>
              </select>
            </div>
            <div>
              <label>Quantity *</label>
              <input
                type="number"
                min="0.01"
                step="any"
                required
                value={usageForm.quantity}
                onChange={(e) => setUsageForm({ ...usageForm, quantity: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label>Order Reference (Optional)</label>
            <select value={usageForm.order} onChange={(e) => setUsageForm({ ...usageForm, order: e.target.value })}>
              <option value="">General floor usage</option>
              {orders.map((o) => (
                <option key={o._id} value={o._id}>
                  {o.orderNumber}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Notes</label>
            <input
              placeholder="Reason or batch reference"
              value={usageForm.notes}
              onChange={(e) => setUsageForm({ ...usageForm, notes: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <Button variant="outline" onClick={() => setUsageModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Updating…' : 'Save Stock Entry'}
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        loading={busy}
        title="Delete Material Record"
        description={`Are you sure you want to delete "${confirmDelete?.item?.name || confirmDelete?.item?.receiptNumber}"? This cannot be undone.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
