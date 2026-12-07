from fastapi import APIRouter, HTTPException
from database import get_collection

router = APIRouter(prefix="/reports", tags=["Reports & Audits"])

@router.get("/stock-ledger")
def get_stock_ledger():
    ledger_col = get_collection("stock_ledger")
    return list(ledger_col.find({}, {"_id": 0}).sort("timestamp", -1))

@router.get("/lot-fulfilment")
def get_lot_fulfilment_report():
    lots_col = get_collection("lots")
    lots = list(lots_col.find({}, {"_id": 0}).sort("created_at", -1))

    report = []
    for lot in lots:
        req_pcs = lot.get("total_requested_pcs", 0)
        disp_pcs = lot.get("dispatched_pcs", 0)
        rem_pcs = lot.get("remaining_pcs", req_pcs)

        pct_fulfilled = round((disp_pcs / req_pcs) * 100.0, 1) if req_pcs > 0 else 0.0

        report.append({
            "lot_id": lot["lot_id"],
            "company_id": lot["company_id"],
            "company_name": lot.get("company_name", ""),
            "style_code": lot.get("style_code", ""),
            "status": lot.get("status", "IN_PROGRESS"),
            "total_requested_pcs": req_pcs,
            "total_requested_dz": lot.get("total_requested_dz", 0.0),
            "dispatched_pcs": disp_pcs,
            "dispatched_dz": lot.get("dispatched_dz", 0.0),
            "remaining_pcs": rem_pcs,
            "fulfilment_pct": pct_fulfilled,
            "target_due_date": lot.get("target_due_date", ""),
            "created_at": lot.get("created_at", "")
        })

    return report

@router.get("/client-statement/{company_id}")
def get_client_statement(company_id: str):
    comp_col = get_collection("companies")
    company = comp_col.find_one({"company_id": company_id}, {"_id": 0})
    if not company:
        raise HTTPException(status_code=404, detail="Client company not found")

    inwards = list(get_collection("inwards").find({"company_id": company_id}, {"_id": 0}))
    lots = list(get_collection("lots").find({"company_id": company_id}, {"_id": 0}))
    dispatches = list(get_collection("dispatches").find({"company_id": company_id}, {"_id": 0}))
    invoices = list(get_collection("invoices").find({"company_id": company_id}, {"_id": 0}))
    payments = list(get_collection("payments").find({"company_id": company_id}, {"_id": 0}))

    return {
        "company": company,
        "raw_material_stock": company.get("raw_materials", {}),
        "inwards": inwards,
        "lots": lots,
        "dispatches": dispatches,
        "invoices": invoices,
        "payments": payments,
        "financial_summary": {
            "billed_amount": company.get("billed_amount", 0.0),
            "paid_amount": company.get("paid_amount", 0.0),
            "outstanding_balance": company.get("outstanding_balance", 0.0)
        }
    }
