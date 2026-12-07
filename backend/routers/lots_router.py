import uuid
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from auth import get_current_owner
from database import get_collection
from models import LotCreate, MaterialIssueRequest

router = APIRouter(prefix="/lots", tags=["Lots & Production Orders"])

DEFAULT_LOTS = [
    {
        "lot_id": "LOT-2026-001",
        "company_id": "CMP-101",
        "company_name": "Apex Innerwear Wholesale Corp",
        "style_code": "TR-101",
        "style_name": "Classic Cotton Inner Elastic Trunk",
        "status": "IN_PROGRESS",
        "size_breakup": [
            {"size": "75 cm (S)", "qty_pcs": 1200},
            {"size": "80 cm (M)", "qty_pcs": 2400},
            {"size": "85 cm (L)", "qty_pcs": 2400},
            {"size": "90 cm (XL)", "qty_pcs": 1200}
        ],
        "total_requested_pcs": 7200,  # 600 dz
        "total_requested_dz": 600.0,
        "stitching_rate_per_piece": 18.50,
        "target_due_date": "2026-11-15",
        "bom": [
            {"material_type": "Fabric (Cotton/Spandex)", "unit": "kg", "qty_per_piece": 0.08},
            {"material_type": "Waistband Elastic (35mm)", "unit": "m", "qty_per_piece": 0.65},
            {"material_type": "Care & Size Label", "unit": "pcs", "qty_per_piece": 2.0}
        ],
        "materials_issued": [
            {"material_type": "Fabric (Cotton/Spandex)", "unit": "kg", "issued_qty": 580.0},
            {"material_type": "Waistband Elastic (35mm)", "unit": "m", "issued_qty": 4700.0},
            {"material_type": "Care & Size Label", "unit": "pcs", "issued_qty": 14500.0}
        ],
        "expected_bom_materials": {
            "Fabric (Cotton/Spandex)": 576.0,  # 7200 * 0.08
            "Waistband Elastic (35mm)": 4680.0, # 7200 * 0.65
            "Care & Size Label": 14400.0       # 7200 * 2.0
        },
        "material_variance": {
            "Fabric (Cotton/Spandex)": {"expected": 576.0, "issued": 580.0, "variance": 4.0, "variance_pct": 0.69},
            "Waistband Elastic (35mm)": {"expected": 4680.0, "issued": 4700.0, "variance": 20.0, "variance_pct": 0.43}
        },
        "stage_summary": {
            "Cutting": {"in": 7200, "ok": 7200, "rework": 0, "reject": 0},
            "Stitching": {"in": 7200, "ok": 7000, "rework": 150, "reject": 50},
            "Checking": {"in": 7000, "ok": 6850, "rework": 100, "reject": 50},
            "Packing": {"in": 6850, "ok": 6800, "rework": 0, "reject": 50}
        },
        "dispatched_pcs": 4800, # 400 dz
        "dispatched_dz": 400.0,
        "remaining_pcs": 2400, # 200 dz
        "created_at": datetime.now(timezone.utc).isoformat()
    }
]

@router.get("")
def list_lots(company_id: Optional[str] = Query(None), status: Optional[str] = Query(None)):
    lots_col = get_collection("lots")
    query = {}
    if company_id:
        query["company_id"] = company_id
    if status:
        query["status"] = status.upper()

    lots = list(lots_col.find(query, {"_id": 0}).sort("created_at", -1))
    if not lots and not query:
        import copy
        lots_col.insert_many(copy.deepcopy(DEFAULT_LOTS))
        lots = list(lots_col.find({}, {"_id": 0}).sort("created_at", -1))

    return lots

@router.get("/{lot_id}")
def get_lot_detail(lot_id: str):
    lots_col = get_collection("lots")
    lot = lots_col.find_one({"lot_id": lot_id}, {"_id": 0})
    if not lot:
        raise HTTPException(status_code=404, detail="Lot production order not found")

    # Fetch stage logs and dispatches for this lot
    stage_logs = list(get_collection("production_stages").find({"lot_id": lot_id}, {"_id": 0}).sort("timestamp", 1))
    dispatches = list(get_collection("dispatches").find({"lot_id": lot_id}, {"_id": 0}))

    lot["stage_logs"] = stage_logs
    lot["dispatches"] = dispatches
    return lot

@router.post("")
def create_lot(req: LotCreate, current_owner: dict = Depends(get_current_owner)):
    lots_col = get_collection("lots")
    comp_col = get_collection("companies")
    styles_col = get_collection("styles")

    company = comp_col.find_one({"company_id": req.company_id})
    if not company:
        raise HTTPException(status_code=400, detail="Client company not found")

    # Get style BOM if not provided
    bom = req.bom
    if not bom:
        style = styles_col.find_one({"style_code": req.style_code})
        if style:
            bom = style.get("bom", [])
        else:
            bom = [
                {"material_type": "Fabric (Cotton/Spandex)", "unit": "kg", "qty_per_piece": 0.08},
                {"material_type": "Waistband Elastic (35mm)", "unit": "m", "qty_per_piece": 0.65},
                {"material_type": "Care & Size Label", "unit": "pcs", "qty_per_piece": 2.0}
            ]
    else:
        bom = [b.model_dump() for b in bom]

    # Calculate total requested pcs & dozens
    total_pcs = sum(item.qty_pcs for item in req.size_breakup)
    if total_pcs <= 0:
        raise HTTPException(status_code=400, detail="Lot requested quantity must be greater than 0")

    total_dz = round(total_pcs / 12.0, 2)

    # Calculate expected material usage based on BOM
    expected_bom = {}
    for item in bom:
        mat = item["material_type"]
        qty = round(total_pcs * item["qty_per_piece"], 3)
        expected_bom[mat] = qty

    lot_count = lots_col.count_documents({}) + 101
    lot_id = f"LOT-{datetime.now().strftime('%Y')}-{lot_count}"

    doc = {
        "lot_id": lot_id,
        "company_id": req.company_id,
        "company_name": company["name"],
        "style_code": req.style_code,
        "style_name": req.style_name,
        "status": "CONFIRMED", # Confirmed order, stock not yet deducted
        "size_breakup": [s.model_dump() for s in req.size_breakup],
        "total_requested_pcs": total_pcs,
        "total_requested_dz": total_dz,
        "stitching_rate_per_piece": req.stitching_rate_per_piece,
        "target_due_date": req.target_due_date,
        "bom": bom,
        "materials_issued": [],
        "expected_bom_materials": expected_bom,
        "material_variance": {},
        "stage_summary": {
            "Cutting": {"in": 0, "ok": 0, "rework": 0, "reject": 0},
            "Stitching": {"in": 0, "ok": 0, "rework": 0, "reject": 0},
            "Checking": {"in": 0, "ok": 0, "rework": 0, "reject": 0},
            "Packing": {"in": 0, "ok": 0, "rework": 0, "reject": 0}
        },
        "dispatched_pcs": 0,
        "dispatched_dz": 0.0,
        "remaining_pcs": total_pcs,
        "notes": req.notes or "",
        "created_by": current_owner["email"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    lots_col.insert_one(doc)
    doc.pop("_id", None)

    get_collection("audit_logs").insert_one({
        "user": current_owner["email"],
        "action": "CREATE_LOT_ORDER",
        "entity": "Lot",
        "entity_id": lot_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "after": doc
    })

    return {"message": "Lot production order created successfully", "lot": doc}

@router.post("/{lot_id}/issue-material")
def issue_material_to_lot(lot_id: str, req: MaterialIssueRequest, current_owner: dict = Depends(get_current_owner)):
    lots_col = get_collection("lots")
    comp_col = get_collection("companies")
    ledger_col = get_collection("stock_ledger")
    audit_col = get_collection("audit_logs")

    lot = lots_col.find_one({"lot_id": lot_id})
    if not lot:
        raise HTTPException(status_code=404, detail="Lot not found")

    company = comp_col.find_one({"company_id": lot["company_id"]})
    if not company:
        raise HTTPException(status_code=400, detail="Associated client company not found")

    raw_materials = company.get("raw_materials", {})

    # Validate company stock availability
    for item in req.items:
        mat_type = item.material_type
        issued_qty = item.issued_qty
        if issued_qty <= 0:
            continue

        avail = raw_materials.get(mat_type, {}).get("qty", 0.0)
        if avail < issued_qty - 0.001:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient {mat_type} stock for {company['name']}. Available: {avail} {item.unit}, Attempted issue: {issued_qty} {item.unit}"
            )

    # Issue materials & update company stock atomically
    existing_issued = lot.get("materials_issued", [])
    issued_dict = {m["material_type"]: m["issued_qty"] for m in existing_issued}

    ledger_entries = []

    for item in req.items:
        mat_type = item.material_type
        issued_qty = item.issued_qty
        unit = item.unit
        if issued_qty <= 0:
            continue

        # Deduct from company raw material stock
        raw_materials[mat_type]["qty"] = round(raw_materials[mat_type]["qty"] - issued_qty, 3)

        # Update lot issued totals
        issued_dict[mat_type] = round(issued_dict.get(mat_type, 0.0) + issued_qty, 3)

        # Build ledger entry
        ledger_entries.append({
            "ledger_id": f"LED-{uuid.uuid4().hex[:8].upper()}",
            "type": "ISSUE_TO_LOT",
            "company_id": lot["company_id"],
            "company_name": company["name"],
            "ref_type": "LOT",
            "ref_id": lot_id,
            "material_type": mat_type,
            "unit": unit,
            "change_qty": -issued_qty,
            "balance_after": raw_materials[mat_type]["qty"],
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "user": current_owner["email"]
        })

    # Update materials_issued list
    updated_issued_list = [{"material_type": k, "unit": "unit", "issued_qty": v} for k, v in issued_dict.items()]

    # Calculate material variance against BOM
    expected_bom = lot.get("expected_bom_materials", {})
    variance_dict = {}
    for mat, exp_qty in expected_bom.items():
        iss_qty = issued_dict.get(mat, 0.0)
        diff = round(iss_qty - exp_qty, 3)
        var_pct = round((diff / exp_qty) * 100.0, 2) if exp_qty > 0 else 0.0
        variance_dict[mat] = {
            "expected": exp_qty,
            "issued": iss_qty,
            "variance": diff,
            "variance_pct": var_pct
        }

    # Save updates
    comp_col.update_one({"company_id": lot["company_id"]}, {"$set": {"raw_materials": raw_materials}})
    lots_col.update_one(
        {"lot_id": lot_id},
        {
            "$set": {
                "materials_issued": updated_issued_list,
                "material_variance": variance_dict,
                "status": "IN_PROGRESS"
            }
        }
    )
    if ledger_entries:
        ledger_col.insert_many(ledger_entries)

    audit_col.insert_one({
        "user": current_owner["email"],
        "action": "ISSUE_MATERIAL_TO_LOT",
        "entity": "Lot",
        "entity_id": lot_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "issued_items": [i.model_dump() for i in req.items]
    })

    return {
        "message": "Materials issued to Lot successfully",
        "materials_issued": updated_issued_list,
        "material_variance": variance_dict
    }
