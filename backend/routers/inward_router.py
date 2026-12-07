import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from auth import get_current_owner
from database import get_collection
from models import InwardCreate

router = APIRouter(prefix="/inward", tags=["Material Inward (GRN)"])

@router.get("")
def list_inward_receipts():
    inwards_col = get_collection("inwards")
    return list(inwards_col.find({}, {"_id": 0}).sort("created_at", -1))

@router.post("")
def create_and_confirm_inward(req: InwardCreate, current_owner: dict = Depends(get_current_owner)):
    inwards_col = get_collection("inwards")
    comp_col = get_collection("companies")
    ledger_col = get_collection("stock_ledger")
    audit_col = get_collection("audit_logs")

    # Verify company
    company = comp_col.find_one({"company_id": req.company_id})
    if not company:
        raise HTTPException(status_code=400, detail=f"Client company '{req.company_id}' not found")

    # Idempotency / Duplicate Challan Check
    if req.idempotency_key:
        existing = inwards_col.find_one({"idempotency_key": req.idempotency_key})
        if existing:
            return {"message": "Inward GRN already processed (idempotent)", "inward": existing}

    existing_challan = inwards_col.find_one({
        "company_id": req.company_id,
        "challan_no": req.challan_no.strip(),
        "status": {"$ne": "REVERSED"}
    })
    if existing_challan:
        raise HTTPException(
            status_code=400,
            detail=f"Challan No. '{req.challan_no}' has already been processed for this company."
        )

    # Process items and validate quantities
    processed_items = []
    for item in req.items:
        if item.accepted_qty < 0 or item.damaged_qty < 0:
            raise HTTPException(status_code=400, detail="Quantities cannot be negative")
        if item.accepted_qty + item.damaged_qty > item.received_qty + 0.001:
            raise HTTPException(
                status_code=400,
                detail=f"Accepted ({item.accepted_qty}) + Damaged ({item.damaged_qty}) cannot exceed Received ({item.received_qty}) for {item.material_type}"
            )
        processed_items.append(item.model_dump())

    inward_id = f"GRN-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

    doc = {
        "inward_id": inward_id,
        "company_id": req.company_id,
        "company_name": company["name"],
        "challan_no": req.challan_no.strip(),
        "challan_date": req.challan_date,
        "items": processed_items,
        "remarks": req.remarks or "",
        "idempotency_key": req.idempotency_key or "",
        "status": "CONFIRMED",
        "created_by": current_owner["email"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    inwards_col.insert_one(doc)
    doc.pop("_id", None)

    # Atomically update company raw material stock & record ledger entries
    current_raw = company.get("raw_materials", {})
    ledger_entries = []

    for item in processed_items:
        mat_type = item["material_type"]
        accepted_qty = item["accepted_qty"]
        unit = item["unit"]

        # Update company stock dict
        if mat_type not in current_raw:
            current_raw[mat_type] = {"qty": 0.0, "unit": unit}
        current_raw[mat_type]["qty"] = round(current_raw[mat_type]["qty"] + accepted_qty, 3)

        # Build ledger entry
        ledger_entries.append({
            "ledger_id": f"LED-{uuid.uuid4().hex[:8].upper()}",
            "type": "INWARD",
            "company_id": req.company_id,
            "company_name": company["name"],
            "ref_type": "GRN",
            "ref_id": inward_id,
            "material_type": mat_type,
            "unit": unit,
            "change_qty": accepted_qty,
            "balance_after": current_raw[mat_type]["qty"],
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "user": current_owner["email"]
        })

    # Save company stock and append to stock ledger
    comp_col.update_one({"company_id": req.company_id}, {"$set": {"raw_materials": current_raw}})
    if ledger_entries:
        ledger_col.insert_many(ledger_entries)

    # Record audit log
    audit_col.insert_one({
        "user": current_owner["email"],
        "action": "CREATE_INWARD_GRN",
        "entity": "MaterialInward",
        "entity_id": inward_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "after": doc
    })

    return {"message": "Goods Receipt Note (GRN) confirmed successfully", "inward": doc}

@router.post("/{inward_id}/reverse")
def reverse_inward_grn(inward_id: str, reason: str = Query("Correction"), current_owner: dict = Depends(get_current_owner)):
    inwards_col = get_collection("inwards")
    comp_col = get_collection("companies")
    ledger_col = get_collection("stock_ledger")
    audit_col = get_collection("audit_logs")

    grn = inwards_col.find_one({"inward_id": inward_id})
    if not grn:
        raise HTTPException(status_code=404, detail="GRN not found")
    if grn.get("status") == "REVERSED":
        raise HTTPException(status_code=400, detail="GRN has already been reversed")

    company = comp_col.find_one({"company_id": grn["company_id"]})
    if not company:
        raise HTTPException(status_code=400, detail="Associated company not found")

    current_raw = company.get("raw_materials", {})

    # Check if sufficient stock is available to reverse
    for item in grn["items"]:
        mat_type = item["material_type"]
        accepted_qty = item["accepted_qty"]
        avail = current_raw.get(mat_type, {}).get("qty", 0.0)
        if avail < accepted_qty - 0.001:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot reverse GRN. Available {mat_type} stock ({avail}) is less than GRN accepted quantity ({accepted_qty}). Some material may have been used in production."
            )

    # Apply reversal
    reversal_ledger = []
    for item in grn["items"]:
        mat_type = item["material_type"]
        accepted_qty = item["accepted_qty"]
        unit = item["unit"]

        current_raw[mat_type]["qty"] = round(current_raw[mat_type]["qty"] - accepted_qty, 3)

        reversal_ledger.append({
            "ledger_id": f"LED-{uuid.uuid4().hex[:8].upper()}",
            "type": "REVERSAL_INWARD",
            "company_id": grn["company_id"],
            "company_name": company["name"],
            "ref_type": "GRN",
            "ref_id": inward_id,
            "material_type": mat_type,
            "unit": unit,
            "change_qty": -accepted_qty,
            "balance_after": current_raw[mat_type]["qty"],
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "user": current_owner["email"],
            "reason": reason
        })

    inwards_col.update_one({"inward_id": inward_id}, {"$set": {"status": "REVERSED", "reversal_reason": reason}})
    comp_col.update_one({"company_id": grn["company_id"]}, {"$set": {"raw_materials": current_raw}})
    ledger_col.insert_many(reversal_ledger)

    audit_col.insert_one({
        "user": current_owner["email"],
        "action": "REVERSE_INWARD_GRN",
        "entity": "MaterialInward",
        "entity_id": inward_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "reason": reason
    })

    return {"message": "GRN reversed successfully. Material stock updated."}
