export interface CompanyRef {
  _id: string;
  name: string;
  companyCode?: string;
  city?: string;
  area?: string;
  phone?: string;
  status?: string;
}

export interface OrderRef {
  _id: string;
  orderNumber: string;
  product?: string;
  status: string;
  orderDate?: string;
  expectedDeliveryDate?: string;
  company?: CompanyRef;
  lines?: Array<{
    style?: string;
    size?: string;
    colour?: string;
    pieces: number;
    dozens?: number;
    rate?: number;
  }>;
  quantities?: {
    orderedPieces?: number;
    receivedPieces?: number;
    stitchedPieces?: number;
    rejectedPieces?: number;
    packedPieces?: number;
    dispatchedPieces?: number;
  };
  summary?: {
    orderedPieces?: number;
    orderedDozens?: number;
    stitchedPieces?: number;
    stitchedDozens?: number;
    packedPieces?: number;
    packedDozens?: number;
    dispatchedPieces?: number;
    dispatchedDozens?: number;
    pendingPieces?: number;
    pendingDozens?: number;
  };
}

export interface MaterialItem {
  _id: string;
  code: string;
  name: string;
  category: 'fabric' | 'elastic' | 'labels' | 'packing' | 'other';
  unit: string;
  onHand: number;
  allocated: number;
  available?: number;
  minStock: number;
  lowStock?: boolean;
  notes?: string;
  status: 'active' | 'inactive';
}

export interface WorkerItem {
  _id: string;
  workerId: string;
  name: string;
  phone?: string;
  address?: string;
  workType?: 'stitching' | 'packing' | 'both';
  operation?: string;
  defaultRatePerDozen: number;
  defaultPackingRate?: number;
  status: 'active' | 'inactive';
  paymentNotes?: string;
  stats?: {
    dailyOutputPieces: number;
    stitchingTodayPieces: number;
    packingTodayPieces: number;
    pendingWorkPieces: number;
    totalEarned: number;
    totalPayable: number;
    grossOutstanding: number;
    pendingAdvanceBalance: number;
    totalPaid: number;
    paymentCount: number;
    recentPayments: any[];
  };
}

export interface StitchingBatchItem {
  _id: string;
  batchNumber: string;
  company?: CompanyRef;
  order?: OrderRef;
  worker?: WorkerItem;
  issueDate: string;
  expectedReturnDate?: string;
  issuedPieces: number;
  issuedDozens?: number;
  completedPieces: number;
  rejectedPieces: number;
  pendingPieces: number;
  ratePerDozen: number;
  incompleteDozenRule: 'proportional' | 'whole_dozen_only' | 'round_up';
  chargeAmount: number;
  status: 'issued' | 'partial_return' | 'completed' | 'cancelled';
  notes?: string;
}

export interface StitchingChargeItem {
  _id: string;
  chargeNumber: string;
  batch?: { _id: string; batchNumber: string };
  worker?: WorkerItem;
  company?: CompanyRef;
  order?: OrderRef;
  completedPieces: number;
  eligibleDozens: number;
  ratePerDozen: number;
  chargeAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  status: 'unpaid' | 'partial' | 'paid';
  createdAt: string;
}

export interface PackingBatchItem {
  _id: string;
  packingNumber: string;
  company?: CompanyRef;
  order?: OrderRef;
  worker?: WorkerItem;
  packingReference?: string;
  packingDate: string;
  packingMode?: 'pieces' | 'dozens' | 'bulk';
  piecesPacked: number;
  dozensPacked: number;
  bulkQuantity?: number;
  packetCount?: number;
  piecesPerPacket?: number;
  cartonCount?: number;
  piecesPerPackage?: number;
  packingRate: number;
  packingUnits: number;
  payableAmount: number;
  paidAmount: number;
  paymentStatus: 'unpaid' | 'partial' | 'paid';
  rejectedPieces?: number;
  remainingUnpacked?: number;
  notes?: string;
}

export interface SettingsData {
  businessName: string;
  currency: string;
  currencySymbol: string;
  piecesPerDozen: number;
  defaultPiecesPerPackage: number;
  defaultRatePerDozen: number;
  defaultPackingRate: number;
  packingPiecesPerUnit: number;
  defaultSourceCompany: string;
  incompleteDozenRule: 'proportional' | 'whole_dozen_only' | 'round_up';
  productName: string;
  backupNotes?: string;
}
