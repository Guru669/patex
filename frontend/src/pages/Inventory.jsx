import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import api from '../api';
import { Badge, Button, Card, Empty, ErrorBanner, Field, Modal, PageHeader, Pagination } from '../components/UI';
import { errorMessage, dateText, qty } from '../lib/format';

export default function Inventory() {
  const [balances, setBalances] = useState([]);
  const [txns, setTxns] = useState({ items: [], total: 0, page: 1, limit: 20 });
  const [error, setError] = useState('');
  const [matOpen, setMatOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [adjOpen, setAdjOpen] = useState(false);
  const [materialForm, setMaterialForm] = useState({ name: '', category: 'fabric', unit: 'pieces', minStock: 0, onHand: 0 });
  const [adj, setAdj] = useState({
    material: '',
    type: 'adjustment',
    adjustmentMode: 'set',
    colour: '',
    bundles: '',
    piecesPerBundle: '',
    quantity: '',
    notes: ''
  });

  async function load(page = 1) {
    const [b, t] = await Promise.all([api.get('/inventory/balances'), api.get('/inventory', { params: { page } })]);
    setBalances(b.data.items);
    setTxns(t.data);
  }

  useEffect(() => {
    load().catch((err) => setError(errorMessage(err)));
  }, []);

  const openNewMaterial = () => {
    setEditingMaterial(null);
    setMaterialForm({ name: '', category: 'fabric', unit: 'pieces', minStock: 0, onHand: 0 });
    setMatOpen(true);
  };

  const openEditMaterial = (m) => {
    setEditingMaterial(m);
    setMaterialForm({
      name: m.name || '',
      category: m.category || 'fabric',
      unit: m.unit || 'pieces',
      minStock: m.minStock || 0,
      onHand: m.onHand ?? 0
    });
    setMatOpen(true);
  };

  const openAddStock = (m) => {
    setAdj({
      material: m._id,
      type: 'adjustment',
      adjustmentMode: 'set',
      colour: '',
      bundles: '',
      piecesPerBundle: '',
      quantity: String(m.onHand ?? ''),
      notes: ''
    });
    setAdjOpen(true);
  };

  const updateAdjCalculation = (field, val) => {
    const next = { ...adj, [field]: val };
    const b = Number(field === 'bundles' ? val : next.bundles) || 0;
    const ppb = Number(field === 'piecesPerBundle' ? val : next.piecesPerBundle) || 0;
    const col = field === 'colour' ? val : next.colour;
    if (b > 0 && ppb > 0) {
      next.quantity = String(b * ppb);
      next.notes = `${col ? `[${col}] ` : ''}${b} bundles × ${ppb} pcs = ${b * ppb} pcs`;
    } else if (col && !next.notes) {
      next.notes = `Color: ${col}`;
    }
    setAdj(next);
  };

  const selectedMat = balances.find((b) => b._id === adj.material);
  const currentOnHand = selectedMat ? Number(selectedMat.onHand) || 0 : 0;
  const enteredQty = Number(adj.quantity) || 0;

  return (
    <div>
      <PageHeader
        title="Inventory"
        subtitle="Physical on-hand stock and order allocations are tracked separately."
        actions={
          <>
            <Button variant="secondary" onClick={openNewMaterial}>
              + Material type
            </Button>
            <Button onClick={() => {
              const firstMat = balances[0];
              setAdj({
                material: firstMat?._id || '',
                type: 'adjustment',
                adjustmentMode: 'set',
                colour: '',
                bundles: '',
                piecesPerBundle: '',
                quantity: String(firstMat?.onHand ?? ''),
                notes: ''
              });
              setAdjOpen(true);
            }}>
              Stock movement
            </Button>
          </>
        }
      />
      <ErrorBanner error={error} onClose={() => setError('')} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {balances.map((m) => (
          <Card key={m._id} className="flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between">
                <p className="font-semibold text-slate-900 dark:text-white">{m.name}</p>
                {m.lowStock && <Badge tone="red">Low</Badge>}
              </div>
              <p className="text-xs uppercase tracking-wider text-slate-500 mt-0.5">{m.category}</p>
              <div className="mt-3 space-y-1 text-sm">
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  On hand: <strong className="text-teal-600 dark:text-teal-400 font-mono text-base">{qty(m.onHand)}</strong> {m.unit}
                </p>
                <p className="text-xs text-slate-500">Allocated: <span className="font-mono">{qty(m.allocated)}</span></p>
                <p className="text-xs text-slate-500">Available: <span className="font-mono">{qty(m.available)}</span></p>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5">
              <Button
                type="button"
                variant="secondary"
                className="!text-[11px] !py-1 !px-2 flex-1"
                onClick={() => openEditMaterial(m)}
              >
                <Pencil size={11} className="inline mr-1" /> Edit
              </Button>
              <Button
                type="button"
                className="!text-[11px] !py-1 !px-2 flex-1"
                onClick={() => openAddStock(m)}
              >
                <Plus size={11} className="inline mr-1" /> Update Stock
              </Button>
              <Button
                type="button"
                variant="danger"
                className="!text-[11px] !py-1 !px-2"
                onClick={async () => {
                  if (window.confirm(`Are you sure you want to delete material "${m.name}"?`)) {
                    try {
                      await api.delete(`/materials/${m._id}`);
                      await load();
                    } catch (err) {
                      setError(errorMessage(err));
                    }
                  }
                }}
              >
                <Trash2 size={11} />
              </Button>
            </div>
          </Card>
        ))}
      </div>
      {!balances.length && <Empty title="No materials" text="Create material types before receiving stock." />}
      <h2 className="mb-3 mt-8 font-semibold">Ledger</h2>
      <div className="table-wrap">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left dark:bg-slate-800">
            <tr>
              {['Txn', 'Type', 'Material', 'Qty', 'On hand after', 'Date', 'Action'].map((h) => (
                <th key={h} className="px-4 py-3">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {txns.items.map((t) => (
              <tr key={t._id} className="border-t border-slate-100 dark:border-slate-800">
                <td className="px-4 py-3">{t.txnNumber}</td>
                <td className="px-4 py-3">{t.type}</td>
                <td className="px-4 py-3">{t.material?.name}</td>
                <td className="px-4 py-3">{qty(t.quantity)}</td>
                <td className="px-4 py-3">{qty(t.onHandAfter)}</td>
                <td className="px-4 py-3">{dateText(t.createdAt)}</td>
                <td className="px-4 py-3">
                  <Button
                    type="button"
                    variant="danger"
                    className="!text-[10px] !py-0.5 !px-1.5"
                    onClick={async () => {
                      if (window.confirm(`Delete transaction ${t.txnNumber}?`)) {
                        try {
                          await api.delete(`/inventory/${t._id}`);
                          await load();
                        } catch (err) {
                          setError(errorMessage(err));
                        }
                      }
                    }}
                  >
                    <Trash2 size={11} />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={txns.page} total={txns.total} limit={txns.limit} onPage={load} />

      <Modal
        open={matOpen}
        title={editingMaterial ? `Edit Material: ${editingMaterial.name}` : 'New Material Type'}
        onClose={() => {
          setMatOpen(false);
          setEditingMaterial(null);
        }}
      >
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              if (editingMaterial) {
                await api.put(`/materials/${editingMaterial._id}`, materialForm);
              } else {
                await api.post('/materials', materialForm);
              }
              setMatOpen(false);
              setEditingMaterial(null);
              await load();
            } catch (err) {
              setError(errorMessage(err));
            }
          }}
        >
          <Field label="Material Name" required>
            <input
              required
              placeholder="e.g. Bigboss 38mm Elastic"
              value={materialForm.name}
              onChange={(e) => setMaterialForm({ ...materialForm, name: e.target.value })}
            />
          </Field>
          <Field label="Category" required>
            <select
              value={materialForm.category}
              onChange={(e) => setMaterialForm({ ...materialForm, category: e.target.value })}
            >
              {['fabric', 'elastic', 'labels', 'packing', 'other'].map((c) => (
                <option key={c} value={c}>{c.toUpperCase()}</option>
              ))}
            </select>
          </Field>
          <Field label="Unit of Measurement" required>
            <input
              required
              placeholder="pieces, meters, rolls, bundles"
              value={materialForm.unit}
              onChange={(e) => setMaterialForm({ ...materialForm, unit: e.target.value })}
            />
          </Field>
          <Field label="Minimum Alert Stock Threshold">
            <input
              type="number"
              min="0"
              value={materialForm.minStock}
              onChange={(e) => setMaterialForm({ ...materialForm, minStock: e.target.value })}
            />
          </Field>
          <Field label="Physical On-Hand Stock Count">
            <input
              type="number"
              min="0"
              value={materialForm.onHand}
              onChange={(e) => setMaterialForm({ ...materialForm, onHand: e.target.value })}
            />
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Updating this value resets physical stock directly and logs an audit transaction.
            </span>
          </Field>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setMatOpen(false);
                setEditingMaterial(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit">{editingMaterial ? 'Update Material' : 'Create Material'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={adjOpen} title="Record Inward Stock / Stock Movement" onClose={() => setAdjOpen(false)}>
        <form
          className="space-y-3 text-xs"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api.post('/inventory/adjust', {
                ...adj,
                quantity: Number(adj.quantity),
                isExactCount: adj.type === 'adjustment' && adj.adjustmentMode === 'set'
              });
              setAdjOpen(false);
              await load();
            } catch (err) {
              setError(errorMessage(err));
            }
          }}
        >
          <Field label="Material" required>
            <select
              required
              value={adj.material}
              onChange={(e) => {
                const matId = e.target.value;
                const m = balances.find((b) => b._id === matId);
                setAdj({
                  ...adj,
                  material: matId,
                  quantity: adj.adjustmentMode === 'set' && m ? String(m.onHand ?? '') : adj.quantity
                });
              }}
            >
              <option value="">Select Material…</option>
              {balances.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name} ({m.category} - current on hand: {m.onHand} {m.unit})
                </option>
              ))}
            </select>
          </Field>

          <Field label="Movement Type" required>
            <select value={adj.type} onChange={(e) => setAdj({ ...adj, type: e.target.value })}>
              <option value="adjustment">Stock Adjustment / Physical Count Reset</option>
              <option value="return">Return from Line (+)</option>
              <option value="consumption">Consumption / Issued to Line (-)</option>
              <option value="damage">Damage (-)</option>
              <option value="wastage">Wastage (-)</option>
            </select>
          </Field>

          {adj.type === 'adjustment' && (
            <Field label="Adjustment Action" required>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <button
                  type="button"
                  className={`p-2 rounded-lg border text-left transition-all ${
                    adj.adjustmentMode === 'set'
                      ? 'border-teal-500 bg-teal-50/50 dark:bg-teal-950/30 font-semibold text-teal-800 dark:text-teal-300'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                  onClick={() =>
                    setAdj({
                      ...adj,
                      adjustmentMode: 'set',
                      quantity: selectedMat ? String(selectedMat.onHand ?? '') : adj.quantity
                    })
                  }
                >
                  <div className="font-medium text-xs">Set Exact Physical Count</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Resets stock to exact count (e.g. 360)</div>
                </button>

                <button
                  type="button"
                  className={`p-2 rounded-lg border text-left transition-all ${
                    adj.adjustmentMode === 'delta'
                      ? 'border-teal-500 bg-teal-50/50 dark:bg-teal-950/30 font-semibold text-teal-800 dark:text-teal-300'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                  onClick={() => setAdj({ ...adj, adjustmentMode: 'delta', quantity: '' })}
                >
                  <div className="font-medium text-xs">Add or Subtract Quantity</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Adds (+50) or removes (-10) from current</div>
                </button>
              </div>
            </Field>
          )}

          <Field label="Color / Shade">
            <input
              placeholder="e.g. Navy Blue, Black, Grey, White"
              value={adj.colour}
              onChange={(e) => updateAdjCalculation('colour', e.target.value)}
            />
          </Field>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-slate-50/60 dark:bg-slate-900/40 space-y-2">
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">
              Bundle & Pieces Calculator (Optional)
            </span>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Bundles Count</label>
                <input
                  type="number"
                  min="1"
                  placeholder="e.g. 10"
                  className="!py-1 !text-xs font-mono font-bold"
                  value={adj.bundles}
                  onChange={(e) => updateAdjCalculation('bundles', e.target.value)}
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Pieces / Bundle</label>
                <input
                  type="number"
                  min="1"
                  placeholder="e.g. 50"
                  className="!py-1 !text-xs font-mono font-bold"
                  value={adj.piecesPerBundle}
                  onChange={(e) => updateAdjCalculation('piecesPerBundle', e.target.value)}
                />
              </div>
            </div>
          </div>

          <Field
            label={
              adj.type === 'adjustment' && adj.adjustmentMode === 'set'
                ? 'Target Exact On-Hand Stock Count'
                : 'Quantity (Pieces / Units)'
            }
            required
          >
            <input
              required
              type="number"
              placeholder={adj.type === 'adjustment' && adj.adjustmentMode === 'set' ? 'e.g. 360' : 'e.g. 500'}
              className="font-mono font-bold text-sm text-teal-600 dark:text-teal-400"
              value={adj.quantity}
              onChange={(e) => setAdj({ ...adj, quantity: e.target.value })}
            />
          </Field>

          {/* Live Preview Box */}
          {selectedMat && (
            <div className="rounded-lg border border-teal-200 bg-teal-50/40 dark:border-teal-900/60 dark:bg-teal-950/20 p-2.5 text-xs space-y-1">
              <p className="font-semibold text-slate-700 dark:text-slate-300">Stock Calculation Preview:</p>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Current Stock On-Hand:</span>
                <span className="font-mono font-bold">{currentOnHand} {selectedMat.unit}</span>
              </div>
              {adj.type === 'adjustment' && adj.adjustmentMode === 'set' ? (
                <>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>New Physical Count Target:</span>
                    <span className="font-mono font-bold text-teal-600 dark:text-teal-400">{enteredQty} {selectedMat.unit}</span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400 border-t border-teal-200/60 dark:border-teal-900/40 pt-1">
                    <span>Adjustment Delta logged to Ledger:</span>
                    <span className="font-mono font-bold">{enteredQty - currentOnHand >= 0 ? `+${enteredQty - currentOnHand}` : enteredQty - currentOnHand} {selectedMat.unit}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Movement Quantity:</span>
                    <span className="font-mono font-bold">{enteredQty} {selectedMat.unit}</span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400 border-t border-teal-200/60 dark:border-teal-900/40 pt-1">
                    <span>New Stock On-Hand After:</span>
                    <span className="font-mono font-bold text-teal-600 dark:text-teal-400">
                      {adj.type === 'consumption' || adj.type === 'damage' || adj.type === 'wastage'
                        ? currentOnHand - enteredQty
                        : currentOnHand + enteredQty}{' '}
                      {selectedMat.unit}
                    </span>
                  </div>
                </>
              )}
            </div>
          )}

          <Field label="Notes / Reference">
            <input
              placeholder="e.g. [Navy Blue] 10 bundles × 50 pcs = 500 pcs"
              value={adj.notes}
              onChange={(e) => setAdj({ ...adj, notes: e.target.value })}
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setAdjOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Record Stock</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
