const Material = require('../models/Material');
const InventoryTransaction = require('../models/InventoryTransaction');
const AppError = require('../utils/AppError');
const { nextCodedId } = require('../utils/ids');
const { toNumber } = require('../utils/quantities');

const STOCK_IN = ['receipt', 'return', 'adjustment'];

async function applyStockChange({
  materialId,
  type,
  quantity,
  unit,
  company,
  order,
  stitchingBatch,
  packingBatch,
  notes,
  reference,
  idempotencyKey,
  allocateDelta = 0,
  affectsOnHand = true,
  isExactCount = false
}) {
  if (idempotencyKey) {
    const existing = await InventoryTransaction.findOne({ idempotencyKey });
    if (existing) return existing;
  }

  const material = await Material.findById(materialId);
  if (!material) throw new AppError('Material not found', 404);

  const currentOnHand = toNumber(material.onHand);
  let qty = toNumber(quantity);

  if (isExactCount) {
    const targetOnHand = qty;
    const delta = targetOnHand - currentOnHand;
    type = 'adjustment';
    qty = delta;
  }

  const alloc = toNumber(allocateDelta);
  const inbound = ['receipt', 'return'].includes(type) || (type === 'adjustment' && qty > 0);
  const signed = inbound || type === 'deallocation' ? Math.abs(qty) : type === 'allocation' ? 0 : -Math.abs(qty);
  const onHandDelta = !affectsOnHand || type === 'allocation' || type === 'deallocation' ? 0 : type === 'adjustment' ? qty : signed;

  const nextOnHand = currentOnHand + onHandDelta;
  const nextAllocated = toNumber(material.allocated) + alloc;
  if (nextOnHand < -0.000001) {
    throw new AppError(`Insufficient physical stock for ${material.name}. On hand: ${material.onHand}`, 400);
  }
  if (nextAllocated < -0.000001) {
    throw new AppError(`Allocated stock for ${material.name} cannot be negative`, 400);
  }
  if (nextAllocated - nextOnHand > 0.000001) {
    throw new AppError(`Allocation cannot exceed physical stock for ${material.name}`, 400);
  }

  material.onHand = nextOnHand;
  material.allocated = nextAllocated;
  await material.save();

  return InventoryTransaction.create({
    txnNumber: await nextCodedId('inventory', 'INV'),
    type,
    material: material._id,
    company,
    order,
    stitchingBatch,
    packingBatch,
    quantity: onHandDelta === 0 ? (alloc || qty) : onHandDelta,
    unit: unit || material.unit,
    onHandAfter: nextOnHand,
    allocatedAfter: nextAllocated,
    notes: notes || (isExactCount ? `Physical stock count set to ${nextOnHand}` : ''),
    reference,
    idempotencyKey
  });
}

module.exports = { applyStockChange, STOCK_IN };
