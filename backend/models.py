from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field, EmailStr

# Auth Models
class LoginRequest(BaseModel):
    email: str
    password: str

class TokenResponse(BaseModel):
    token: str
    owner: Dict[str, Any]

class ResetPasswordRequest(BaseModel):
    email: str
    newPassword: str

# Product & Trunks Config Models
class BOMItem(BaseModel):
    material_type: str  # Fabric, Elastic, Care Label, Size Label, Packaging Box
    unit: str  # kg, m, pcs
    qty_per_piece: float

class PackagingRule(BaseModel):
    pcs_per_dozen: int = 12
    dozens_per_box: int = 10  # 120 pcs per box

class StyleConfig(BaseModel):
    style_code: str  # e.g. TR-101
    style_name: str  # e.g. Classic Cotton Trunk
    available_sizes: List[str] = ["75 cm (S)", "80 cm (M)", "85 cm (L)", "90 cm (XL)", "95 cm (2XL)", "100 cm (3XL)"]
    available_colors: List[str] = ["Navy", "Grey", "White", "Black", "Royal Blue"]
    stitching_rate_per_piece: float = 18.50  # ₹18.50 per piece (₹222 / dozen)
    bom: List[BOMItem] = [
        BOMItem(material_type="Fabric (Cotton/Spandex)", unit="kg", qty_per_piece=0.08),
        BOMItem(material_type="Waistband Elastic (35mm)", unit="m", qty_per_piece=0.65),
        BOMItem(material_type="Care & Size Label", unit="pcs", qty_per_piece=2.0)
    ]

# Company Models (Client Enterprises & Vendor Suppliers)
class CompanyCreate(BaseModel):
    name: str
    company_type: str = "CLIENT"  # CLIENT or SUPPLIER
    gstin: Optional[str] = ""
    contact_person: Optional[str] = ""
    phone: Optional[str] = ""
    email: Optional[str] = ""
    address: Optional[str] = ""
    default_stitching_rate: float = 18.50

class CompanyUpdate(BaseModel):
    name: Optional[str] = None
    company_type: Optional[str] = None
    gstin: Optional[str] = None
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    default_stitching_rate: Optional[float] = None

# Material Inward (GRN)
class InwardItem(BaseModel):
    material_type: str  # Fabric, Elastic, Care Label, Packing Boxes
    unit: str  # kg, m, pcs
    received_qty: float
    accepted_qty: float
    damaged_qty: float = 0.0

class InwardCreate(BaseModel):
    company_id: str
    challan_no: str
    challan_date: str
    items: List[InwardItem]
    remarks: Optional[str] = ""
    idempotency_key: Optional[str] = ""

# Lot / Production Order Models
class SizeQtyBreakup(BaseModel):
    size: str
    qty_pcs: int

class LotCreate(BaseModel):
    company_id: str
    style_code: str
    style_name: str
    size_breakup: List[SizeQtyBreakup]
    target_due_date: str
    stitching_rate_per_piece: float = 18.50
    bom: Optional[List[BOMItem]] = None
    notes: Optional[str] = ""

class MaterialIssueItem(BaseModel):
    material_type: str
    unit: str
    issued_qty: float

class MaterialIssueRequest(BaseModel):
    lot_id: str
    items: List[MaterialIssueItem]

# Production Stage Logging
class ProductionStageEntry(BaseModel):
    lot_id: str
    stage_name: str  # Cutting, Stitching, Checking, Packing
    operator_name: Optional[str] = "Line #1"
    date: str
    qty_in: int
    qty_ok: int
    rework_qty: int = 0
    reject_qty: int = 0
    notes: Optional[str] = ""

# Dispatch Models
class DispatchItem(BaseModel):
    size: str
    qty_pcs: int

class DispatchCreate(BaseModel):
    lot_id: str
    company_id: str
    dispatch_date: str
    delivery_challan_no: str
    vehicle_no: Optional[str] = ""
    items: List[DispatchItem]
    remarks: Optional[str] = ""

# Billing & Payment & Expense Models
class InvoiceCreate(BaseModel):
    company_id: str
    dispatch_id: Optional[str] = ""
    invoice_date: str
    due_date: str
    dispatched_pcs: int
    stitching_rate_per_piece: float
    gst_percentage: float = 0.0  # Job work GST (0% or 5%)
    notes: Optional[str] = ""

class PaymentCreate(BaseModel):
    company_id: str
    payment_date: str
    amount: float
    payment_mode: str  # Cash, NEFT, UPI, Cheque
    reference_no: Optional[str] = ""
    notes: Optional[str] = ""

class ExpenseCreate(BaseModel):
    expense_date: str
    category: str  # Wages, Thread & Trims, Power/Electricity, Machine Maintenance, Transport, Misc
    amount: float
    vendor_id: Optional[str] = ""
    payment_mode: str = "Cash"
    notes: Optional[str] = ""
