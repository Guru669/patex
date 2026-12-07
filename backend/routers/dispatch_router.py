import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from auth import get_current_owner
from database import get_collection
from models import DispatchCreate

router = APIRouter(prefix="/dispatch", tags=["Outbound Dispatch & Challans"])

DEFAULT_DISPATCHES = [
    {
        "dispatch_id": "DSP-2026-001",
        "lot_id": "LOT-2026-001",
        "company_id": "CMP-101",
        "company_name": "Apex Innerwear Wholesale Corp",
        "delivery_challan_no": "DC-2026-88",
        "dispatch_date": "2026-10-18",
        "vehicle_no": "TN-37-AB-4020",
        "total_dispatched_pcs": 4800, # 400 dz
        "total_dispatched_dz": 400.0,
        "items": [
            {"size": "75 cm (S)", "qty_pcs": 1200},
            {"size": "80 cm (M)", "qty_pcs": 2400},
            {"size": "85 cm (L)", "qty_pcs": 1200}
        ],
        "stitching_rate_per_piece": 18.50,
        "billing_amount": 88800.0, # 4800 * 18.50
        "status": "CONFIRMED",
        "created_by": "guru3110@gmail.com",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
]

@router.get("")
def list_dispatches():
    dispatch_col = get_collection("dispatches")
    dispatches = list(dispatch_col.find({}, {"_id": 0}).sort("created_at", -1))
    if not dispatches:
        import copy
        dispatch_col.insert_many(copy.deepcopy(DEFAULT_DISPATCHES))
        dispatches = list(dispatch_col.find({}, {"_id": 0}).sort("created_at", -1))
    return dispatches

@router.post("")
def create_and_confirm_dispatch(req: DispatchCreate, current_owner: dict = Depends(get_current_owner)):
    dispatch_col = get_collection("dispatches")
    lots_col = get_collection("lots")
    comp_col = get_collection("companies")
    ledger_col = get_collection("stock_ledger")
    invoices_col = get_collection("invoices")
    audit_col = get_collection("audit_logs")

    lot = lots_col.find_one({"lot_id": req.lot_id})
    if not lot:
        raise HTTPException(status_code=404, detail="Lot not found")

    company = comp_col.find_one({"company_id": req.company_id})
    if not company:
        raise HTTPException(status_code=400, detail="Client company not found")

    # Prevent duplicate delivery challan for company
    dup_challan = dispatch_col.find_one({
        "company_id": req.company_id,
        "delivery_challan_no": req.delivery_challan_no.strip(),
        "status": {"$ne": "REVERSED"}
    })
    if dup_challan:
        raise HTTPException(
            status_code=400,
            detail=f"Delivery Challan No. '{req.delivery_challan_no}' already exists for {company['name']}"
        )

    # Calculate dispatch totals
    total_pcs = sum(item.qty_pcs for item in req.items)
    if total_pcs <= 0:
        raise HTTPException(status_code=400, detail="Dispatch quantity must be greater than 0")

    total_dz = round(total_pcs / 12.0, 2)

    # Check available packed OK pieces from lot packing stage summary
    packing_ok = lot.get("stage_summary", {}).get("Packing", {}).get("ok", total_pcs)
    already_dispatched = lot.get("dispatched_pcs", 0)

    # Check over-dispatch against Lot total requested pieces
    remaining_pcs = lot.get("total_requested_pcs", 0) - already_dispatched
    if total_pcs > remaining_pcs:
        raise HTTPException(
            status_code=400,
            detail=f"Over-dispatch error. Attempting to dispatch {total_pcs} pcs, but remaining lot demand is only {remaining_pcs} pcs."
        )

    dispatch_id = f"DSP-{datetime.now().strftime('%Y')}-{uuid.uuid4().hex[:6].upper()}"
    rate = lot.get("stitching_rate_per_piece", company.get("default_stitching_rate", 18.50))
    billing_amt = round(total_pcs * rate, 2)

    dispatch_doc = {
        "dispatch_id": dispatch_id,
        "lot_id": req.lot_id,
        "company_id": req.company_id,
        "company_name": company["name"],
        "delivery_challan_no": req.delivery_challan_no.strip(),
        "dispatch_date": req.dispatch_date,
        "vehicle_no": req.vehicle_no or "",
        "total_dispatched_pcs": total_pcs,
        "total_dispatched_dz": total_dz,
        "items": [i.model_dump() for i in req.items],
        "stitching_rate_per_piece": rate,
        "billing_amount": billing_amt,
        "remarks": req.remarks or "",
        "status": "CONFIRMED",
        "created_by": current_owner["email"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    dispatch_col.insert_one(dispatch_doc)
    dispatch_doc.pop("_id", None)

    # Update Lot fulfilment quantities & status
    new_dispatched_pcs = already_dispatched + total_pcs
    new_dispatched_dz = round(new_dispatched_pcs / 12.0, 2)
    new_remaining_pcs = max(0, lot.get("total_requested_pcs", 0) - new_dispatched_pcs)

    lot_status = "COMPLETED" if new_remaining_pcs == 0 else "IN_PROGRESS"

    lots_col.update_one(
        {"lot_id": req.lot_id},
        {
            "$set": {
                "dispatched_pcs": new_dispatched_pcs,
                "dispatched_dz": new_dispatched_dz,
                "remaining_pcs": new_remaining_pcs,
                "status": lot_status
            }
        }
    )

    # Write stock ledger entry for finished goods dispatch
    ledger_entry = {
        "ledger_id": f"LED-{uuid.uuid4().hex[:8].upper()}",
        "type": "DISPATCH_FINISHED_GOODS",
        "company_id": req.company_id,
        "company_name": company["name"],
        "ref_type": "DISPATCH",
        "ref_id": dispatch_id,
        "material_type": f"Finished Trunks ({lot.get('style_code')})",
        "unit": "pcs",
        "change_qty": -total_pcs,
        "balance_after": 0,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "user": current_owner["email"]
    }
    ledger_col.insert_one(ledger_entry)

    # Auto-generate Job-Work Invoice
    inv_count = invoices_col.count_documents({}) + 101
    invoice_id = f"INV-{datetime.now().strftime('%Y')}-{inv_count}"

    invoice_doc = {
        "invoice_id": invoice_id,
        "company_id": req.company_id,
        "company_name": company["name"],
        "dispatch_id": dispatch_id,
        "lot_id": req.lot_id,
        "delivery_challan_no": req.delivery_challan_no,
        "invoice_date": req.dispatch_date,
        "due_date": req.dispatch_date,
        "dispatched_pcs": total_pcs,
        "dispatched_dz": total_dz,
        "stitching_rate_per_piece": rate,
        "subtotal": billing_amt,
        "gst_percentage": 0.0,
        "gst_amount": 0.0,
        "total_amount": billing_amt,
        "paid_amount": 0.0,
        "outstanding_amount": billing_amt,
        "status": "UNPAID",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    invoices_col.insert_one(invoice_doc)
    invoice_doc.pop("_id", None)

    # Update company financial summary (billed & outstanding)
    new_billed = round(company.get("billed_amount", 0.0) + billing_amt, 2)
    new_paid = company.get("paid_amount", 0.0)
    new_outstanding = round(new_billed - new_paid, 2)

    comp_col.update_one(
        {"company_id": req.company_id},
        {"$set": {"billed_amount": new_billed, "outstanding_balance": new_outstanding}}
    )

    audit_col.insert_one({
        "user": current_owner["email"],
        "action": "CREATE_DISPATCH",
        "entity": "Dispatch",
        "entity_id": dispatch_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "after": dispatch_doc
    })

    return {
        "message": "Dispatch recorded & Invoice generated successfully",
        "dispatch": dispatch_doc,
        "invoice": invoice_doc
    }
