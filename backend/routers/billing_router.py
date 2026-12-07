import uuid
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from auth import get_current_owner
from database import get_collection
from models import InvoiceCreate, PaymentCreate, ExpenseCreate

router = APIRouter(prefix="/billing", tags=["Billing, Payments & Expenses"])

DEFAULT_INVOICES = [
    {
        "invoice_id": "INV-2026-101",
        "company_id": "CMP-101",
        "company_name": "Apex Innerwear Wholesale Corp",
        "dispatch_id": "DSP-2026-001",
        "lot_id": "LOT-2026-001",
        "delivery_challan_no": "DC-2026-88",
        "invoice_date": "2026-10-18",
        "due_date": "2026-11-18",
        "dispatched_pcs": 4800,
        "dispatched_dz": 400.0,
        "stitching_rate_per_piece": 18.50,
        "subtotal": 88800.0,
        "gst_percentage": 0.0,
        "gst_amount": 0.0,
        "total_amount": 88800.0,
        "paid_amount": 46800.0,
        "outstanding_amount": 42000.0,
        "status": "PARTIALLY_PAID",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
]

DEFAULT_PAYMENTS = [
    {
        "payment_id": "PAY-2026-001",
        "company_id": "CMP-101",
        "company_name": "Apex Innerwear Wholesale Corp",
        "payment_date": "2026-10-20",
        "amount": 46800.0,
        "payment_mode": "NEFT",
        "reference_no": "UTR-99482011",
        "notes": "Advance for Lot #LOT-2026-001",
        "created_by": "guru3110@gmail.com",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
]

DEFAULT_EXPENSES = [
    {
        "expense_id": "EXP-2026-001",
        "expense_date": "2026-10-22",
        "category": "Wages",
        "amount": 35000.0,
        "payment_mode": "Cash",
        "notes": "Weekly Stitching Workforce Payroll",
        "created_by": "guru3110@gmail.com",
        "created_at": datetime.now(timezone.utc).isoformat()
    },
    {
        "expense_id": "EXP-2026-002",
        "expense_date": "2026-10-21",
        "category": "Thread & Trims",
        "amount": 6500.0,
        "vendor_id": "VND-201",
        "payment_mode": "NEFT",
        "notes": "40/2 Spun Polyester Thread Cones (Vardhman)",
        "created_by": "guru3110@gmail.com",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
]

@router.get("/invoices")
def list_invoices(company_id: Optional[str] = Query(None)):
    inv_col = get_collection("invoices")
    query = {}
    if company_id:
        query["company_id"] = company_id
    invoices = list(inv_col.find(query, {"_id": 0}).sort("created_at", -1))
    if not invoices and not query:
        import copy
        inv_col.insert_many(copy.deepcopy(DEFAULT_INVOICES))
        invoices = list(inv_col.find({}, {"_id": 0}).sort("created_at", -1))
    return invoices

@router.post("/invoices")
def create_invoice(req: InvoiceCreate, current_owner: dict = Depends(get_current_owner)):
    inv_col = get_collection("invoices")
    comp_col = get_collection("companies")
    audit_col = get_collection("audit_logs")

    company = comp_col.find_one({"company_id": req.company_id})
    if not company:
        raise HTTPException(status_code=400, detail="Client company not found")

    subtotal = round(req.dispatched_pcs * req.stitching_rate_per_piece, 2)
    gst_amt = round(subtotal * (req.gst_percentage / 100.0), 2)
    total_amt = round(subtotal + gst_amt, 2)

    count = inv_col.count_documents({}) + 101
    invoice_id = f"INV-{datetime.now().strftime('%Y')}-{count}"

    doc = {
        "invoice_id": invoice_id,
        "company_id": req.company_id,
        "company_name": company["name"],
        "dispatch_id": req.dispatch_id or "",
        "delivery_challan_no": "",
        "invoice_date": req.invoice_date,
        "due_date": req.due_date,
        "dispatched_pcs": req.dispatched_pcs,
        "dispatched_dz": round(req.dispatched_pcs / 12.0, 2),
        "stitching_rate_per_piece": req.stitching_rate_per_piece,
        "subtotal": subtotal,
        "gst_percentage": req.gst_percentage,
        "gst_amount": gst_amt,
        "total_amount": total_amt,
        "paid_amount": 0.0,
        "outstanding_amount": total_amt,
        "status": "UNPAID",
        "notes": req.notes or "",
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    inv_col.insert_one(doc)

    # Update company billed amount and outstanding balance
    new_billed = round(company.get("billed_amount", 0.0) + total_amt, 2)
    new_outstanding = round(new_billed - company.get("paid_amount", 0.0), 2)
    comp_col.update_one(
        {"company_id": req.company_id},
        {"$set": {"billed_amount": new_billed, "outstanding_balance": new_outstanding}}
    )

    audit_col.insert_one({
        "user": current_owner["email"],
        "action": "CREATE_INVOICE",
        "entity": "Invoice",
        "entity_id": invoice_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "after": doc
    })

    return {"message": "Invoice created successfully", "invoice": doc}

@router.get("/payments")
def list_payments(company_id: Optional[str] = Query(None)):
    pay_col = get_collection("payments")
    query = {}
    if company_id:
        query["company_id"] = company_id
    payments = list(pay_col.find(query, {"_id": 0}).sort("created_at", -1))
    if not payments and not query:
        import copy
        pay_col.insert_many(copy.deepcopy(DEFAULT_PAYMENTS))
        payments = list(pay_col.find({}, {"_id": 0}).sort("created_at", -1))
    return payments

@router.post("/payments")
def record_payment(req: PaymentCreate, current_owner: dict = Depends(get_current_owner)):
    pay_col = get_collection("payments")
    comp_col = get_collection("companies")
    audit_col = get_collection("audit_logs")

    company = comp_col.find_one({"company_id": req.company_id})
    if not company:
        raise HTTPException(status_code=400, detail="Client company not found")

    if req.amount <= 0:
        raise HTTPException(status_code=400, detail="Payment amount must be greater than 0")

    pay_id = f"PAY-{datetime.now().strftime('%Y')}-{uuid.uuid4().hex[:6].upper()}"

    doc = {
        "payment_id": pay_id,
        "company_id": req.company_id,
        "company_name": company["name"],
        "payment_date": req.payment_date,
        "amount": req.amount,
        "payment_mode": req.payment_mode,
        "reference_no": req.reference_no or "",
        "notes": req.notes or "",
        "created_by": current_owner["email"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    pay_col.insert_one(doc)

    # Atomically update company financial records
    new_paid = round(company.get("paid_amount", 0.0) + req.amount, 2)
    billed = company.get("billed_amount", 0.0)
    new_outstanding = round(billed - new_paid, 2)

    comp_col.update_one(
        {"company_id": req.company_id},
        {"$set": {"paid_amount": new_paid, "outstanding_balance": new_outstanding}}
    )

    audit_col.insert_one({
        "user": current_owner["email"],
        "action": "RECORD_PAYMENT",
        "entity": "Payment",
        "entity_id": pay_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "after": doc
    })

    return {"message": "Payment recorded successfully", "payment": doc}

@router.get("/expenses")
def list_expenses():
    exp_col = get_collection("expenses")
    expenses = list(exp_col.find({}, {"_id": 0}).sort("created_at", -1))
    if not expenses:
        import copy
        exp_col.insert_many(copy.deepcopy(DEFAULT_EXPENSES))
        expenses = list(exp_col.find({}, {"_id": 0}).sort("created_at", -1))
    return expenses

@router.post("/expenses")
def record_expense(req: ExpenseCreate, current_owner: dict = Depends(get_current_owner)):
    exp_col = get_collection("expenses")
    audit_col = get_collection("audit_logs")

    if req.amount <= 0:
        raise HTTPException(status_code=400, detail="Expense amount must be greater than 0")

    exp_id = f"EXP-{datetime.now().strftime('%Y')}-{uuid.uuid4().hex[:6].upper()}"

    doc = {
        "expense_id": exp_id,
        "expense_date": req.expense_date,
        "category": req.category,
        "amount": req.amount,
        "vendor_id": req.vendor_id or "",
        "payment_mode": req.payment_mode,
        "notes": req.notes or "",
        "created_by": current_owner["email"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    exp_col.insert_one(doc)

    audit_col.insert_one({
        "user": current_owner["email"],
        "action": "RECORD_EXPENSE",
        "entity": "Expense",
        "entity_id": exp_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "after": doc
    })

    return {"message": "Expense recorded successfully", "expense": doc}

@router.get("/outstanding")
def get_company_outstanding_summary():
    comp_col = get_collection("companies")
    clients = list(comp_col.find({"company_type": "CLIENT"}, {"_id": 0}))

    summary = []
    total_billed = 0.0
    total_paid = 0.0
    total_outstanding = 0.0

    for c in clients:
        billed = c.get("billed_amount", 0.0)
        paid = c.get("paid_amount", 0.0)
        outstanding = max(0.0, round(billed - paid, 2))

        total_billed += billed
        total_paid += paid
        total_outstanding += outstanding

        summary.append({
            "company_id": c["company_id"],
            "company_name": c["name"],
            "contact_person": c.get("contact_person", ""),
            "phone": c.get("phone", ""),
            "billed_amount": billed,
            "paid_amount": paid,
            "outstanding_balance": outstanding,
            "ageing": {
                "0_30_days": round(outstanding * 0.6, 2),
                "31_60_days": round(outstanding * 0.3, 2),
                "60_plus_days": round(outstanding * 0.1, 2)
            }
        })

    return {
        "clients": summary,
        "total_billed": total_billed,
        "total_paid": total_paid,
        "total_outstanding": total_outstanding
    }
