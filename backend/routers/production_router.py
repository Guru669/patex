import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from auth import get_current_owner
from database import get_collection
from models import ProductionStageEntry

router = APIRouter(prefix="/production", tags=["Production Stages & WIP Board"])

STAGE_ORDER = ["Cutting", "Stitching", "Checking", "Packing"]

@router.get("/board")
def get_production_wip_board():
    lots_col = get_collection("lots")
    active_lots = list(lots_col.find({"status": {"$in": ["CONFIRMED", "IN_PROGRESS"]}}, {"_id": 0}))

    wip_summary = {
        "Cutting": {"total_pcs": 0, "lots_count": 0},
        "Stitching": {"total_pcs": 0, "lots_count": 0},
        "Checking": {"total_pcs": 0, "lots_count": 0},
        "Packing": {"total_pcs": 0, "lots_count": 0}
    }

    total_rejects = 0
    total_rework = 0

    for lot in active_lots:
        summary = lot.get("stage_summary", {})
        for stage in STAGE_ORDER:
            stg_data = summary.get(stage, {})
            ok_pcs = stg_data.get("ok", 0)
            in_pcs = stg_data.get("in", 0)
            # WIP pieces in stage = in_pcs - ok_pcs - rejects
            wip_in_stage = max(0, in_pcs - ok_pcs - stg_data.get("reject", 0))
            if wip_in_stage > 0:
                wip_summary[stage]["total_pcs"] += wip_in_stage
                wip_summary[stage]["lots_count"] += 1

            total_rejects += stg_data.get("reject", 0)
            total_rework += stg_data.get("rework", 0)

    return {
        "active_lots": active_lots,
        "wip_summary": wip_summary,
        "total_rejects": total_rejects,
        "total_rework": total_rework
    }

@router.post("/stage")
def log_production_stage_entry(req: ProductionStageEntry, current_owner: dict = Depends(get_current_owner)):
    lots_col = get_collection("lots")
    stages_col = get_collection("production_stages")
    audit_col = get_collection("audit_logs")

    lot = lots_col.find_one({"lot_id": req.lot_id})
    if not lot:
        raise HTTPException(status_code=404, detail="Lot not found")

    stage_name = req.stage_name
    if stage_name not in STAGE_ORDER:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid stage '{stage_name}'. Must be one of {STAGE_ORDER}"
        )

    # Validate math: qty_in must equal qty_ok + rework_qty + reject_qty
    if req.qty_in != req.qty_ok + req.rework_qty + req.reject_qty:
        raise HTTPException(
            status_code=400,
            detail=f"Quantity mismatch: Qty In ({req.qty_in}) must equal OK ({req.qty_ok}) + Rework ({req.rework_qty}) + Reject ({req.reject_qty})"
        )

    # Validate Stage-to-Stage Limits
    summary = lot.get("stage_summary", {
        "Cutting": {"in": 0, "ok": 0, "rework": 0, "reject": 0},
        "Stitching": {"in": 0, "ok": 0, "rework": 0, "reject": 0},
        "Checking": {"in": 0, "ok": 0, "rework": 0, "reject": 0},
        "Packing": {"in": 0, "ok": 0, "rework": 0, "reject": 0}
    })

    current_stage_in = summary.get(stage_name, {}).get("in", 0) + req.qty_in

    if stage_name == "Cutting":
        max_allowed = lot.get("total_requested_pcs", 0)
        if current_stage_in > max_allowed:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot process {current_stage_in} pcs in Cutting. Maximum allowed for Lot is {max_allowed} pcs."
            )
    elif stage_name == "Stitching":
        # Stitching qty_in limited by Cutting OK pcs (if cutting was performed) or Lot requested pcs
        cutting_ok = summary.get("Cutting", {}).get("ok", 0)
        max_allowed = cutting_ok if cutting_ok > 0 else lot.get("total_requested_pcs", 0)
        # Also account for rework pieces looping back to stitching
        max_allowed += summary.get("Stitching", {}).get("rework", 0)
        if current_stage_in > max_allowed + 10:  # slight allowance
            raise HTTPException(
                status_code=400,
                detail=f"Cannot pass {req.qty_in} pcs into Stitching. Previous Cutting stage only produced {cutting_ok} OK pcs."
            )
    elif stage_name == "Checking":
        stitching_ok = summary.get("Stitching", {}).get("ok", 0)
        if current_stage_in > stitching_ok + 10:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot pass {req.qty_in} pcs into Checking. Previous Stitching stage only produced {stitching_ok} OK pcs."
            )
    elif stage_name == "Packing":
        checking_ok = summary.get("Checking", {}).get("ok", 0)
        if current_stage_in > checking_ok + 10:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot pass {req.qty_in} pcs into Packing. Previous Checking stage only produced {checking_ok} OK pcs."
            )

    # Log stage entry
    log_id = f"STG-{uuid.uuid4().hex[:8].upper()}"
    log_doc = {
        "log_id": log_id,
        "lot_id": req.lot_id,
        "stage_name": stage_name,
        "operator_name": req.operator_name or "Line #1",
        "date": req.date,
        "qty_in": req.qty_in,
        "qty_ok": req.qty_ok,
        "rework_qty": req.rework_qty,
        "reject_qty": req.reject_qty,
        "notes": req.notes or "",
        "user": current_owner["email"],
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    stages_col.insert_one(log_doc)

    # Update summary on lot
    stg_summary = summary.get(stage_name, {"in": 0, "ok": 0, "rework": 0, "reject": 0})
    stg_summary["in"] += req.qty_in
    stg_summary["ok"] += req.qty_ok
    stg_summary["rework"] += req.rework_qty
    stg_summary["reject"] += req.reject_qty

    summary[stage_name] = stg_summary

    lots_col.update_one(
        {"lot_id": req.lot_id},
        {"$set": {"stage_summary": summary, "status": "IN_PROGRESS"}}
    )

    audit_col.insert_one({
        "user": current_owner["email"],
        "action": "LOG_PRODUCTION_STAGE",
        "entity": "ProductionStage",
        "entity_id": log_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "after": log_doc
    })

    return {"message": f"{stage_name} stage logged successfully", "stage_log": log_doc, "updated_summary": summary}
