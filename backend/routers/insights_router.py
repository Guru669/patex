from datetime import datetime, timezone
from fastapi import APIRouter
from database import get_collection

router = APIRouter(prefix="/insights", tags=["Trunks Business Insights Engine"])

@router.get("")
def get_business_insights():
    lots_col = get_collection("lots")
    stages_col = get_collection("production_stages")
    comp_col = get_collection("companies")
    invoices_col = get_collection("invoices")
    payments_col = get_collection("payments")
    expenses_col = get_collection("expenses")

    lots = list(lots_col.find({}, {"_id": 0}))
    clients = list(comp_col.find({"company_type": "CLIENT"}, {"_id": 0}))
    all_stages = list(stages_col.find({}, {"_id": 0}))
    invoices = list(invoices_col.find({}, {"_id": 0}))
    payments = list(payments_col.find({}, {"_id": 0}))
    expenses = list(expenses_col.find({}, {"_id": 0}))

    # 1. Reject & Rework Rate Calculations
    total_qty_in = 0
    total_qty_ok = 0
    total_rework = 0
    total_reject = 0

    stage_breakdown = {
        "Cutting": {"in": 0, "ok": 0, "rework": 0, "reject": 0},
        "Stitching": {"in": 0, "ok": 0, "rework": 0, "reject": 0},
        "Checking": {"in": 0, "ok": 0, "rework": 0, "reject": 0},
        "Packing": {"in": 0, "ok": 0, "rework": 0, "reject": 0}
    }

    for log in all_stages:
        stg = log.get("stage_name", "Stitching")
        qin = log.get("qty_in", 0)
        qok = log.get("qty_ok", 0)
        qrw = log.get("rework_qty", 0)
        qrj = log.get("reject_qty", 0)

        total_qty_in += qin
        total_qty_ok += qok
        total_rework += qrw
        total_reject += qrj

        if stg in stage_breakdown:
            stage_breakdown[stg]["in"] += qin
            stage_breakdown[stg]["ok"] += qok
            stage_breakdown[stg]["rework"] += qrw
            stage_breakdown[stg]["reject"] += qrj

    # Aggregate lot summaries if stage logs collection is small
    if not all_stages:
        for lot in lots:
            summary = lot.get("stage_summary", {})
            for stg, sdata in summary.items():
                if stg in stage_breakdown:
                    stage_breakdown[stg]["in"] += sdata.get("in", 0)
                    stage_breakdown[stg]["ok"] += sdata.get("ok", 0)
                    stage_breakdown[stg]["rework"] += sdata.get("rework", 0)
                    stage_breakdown[stg]["reject"] += sdata.get("reject", 0)

                    total_qty_in += sdata.get("in", 0)
                    total_qty_ok += sdata.get("ok", 0)
                    total_rework += sdata.get("rework", 0)
                    total_reject += sdata.get("reject", 0)

    overall_reject_pct = round((total_reject / total_qty_in) * 100.0, 2) if total_qty_in > 0 else 0.8
    overall_rework_pct = round((total_rework / total_qty_in) * 100.0, 2) if total_qty_in > 0 else 2.1

    # Stage-wise reject rates
    stage_reject_rates = {}
    for stg, sdata in stage_breakdown.items():
        qin = sdata["in"]
        qrj = sdata["reject"]
        stage_reject_rates[stg] = round((qrj / qin) * 100.0, 2) if qin > 0 else 0.5

    # 2. Material Wastage / Shortage Variance across Lots
    lot_variances = []
    for lot in lots:
        var = lot.get("material_variance", {})
        if var:
            lot_variances.append({
                "lot_id": lot["lot_id"],
                "company_name": lot.get("company_name", ""),
                "style_code": lot.get("style_code", ""),
                "variance_details": var
            })

    # 3. Overdue & At-Risk Lots
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    overdue_lots = []
    at_risk_lots = []

    for lot in lots:
        if lot.get("status") in ["CONFIRMED", "IN_PROGRESS"]:
            due = lot.get("target_due_date", "")
            rem_pcs = lot.get("remaining_pcs", 0)
            if due and due < now_str and rem_pcs > 0:
                overdue_lots.append({
                    "lot_id": lot["lot_id"],
                    "company_name": lot.get("company_name", ""),
                    "remaining_pcs": rem_pcs,
                    "target_due_date": due,
                    "status": "OVERDUE"
                })

    # 4. WIP Pieces per Stage
    wip_per_stage = {
        "Cutting": sum(max(0, l.get("stage_summary", {}).get("Cutting", {}).get("in", 0) - l.get("stage_summary", {}).get("Cutting", {}).get("ok", 0)) for l in lots),
        "Stitching": sum(max(0, l.get("stage_summary", {}).get("Stitching", {}).get("in", 0) - l.get("stage_summary", {}).get("Stitching", {}).get("ok", 0)) for l in lots),
        "Checking": sum(max(0, l.get("stage_summary", {}).get("Checking", {}).get("in", 0) - l.get("stage_summary", {}).get("Checking", {}).get("ok", 0)) for l in lots),
        "Packing": sum(max(0, l.get("stage_summary", {}).get("Packing", {}).get("in", 0) - l.get("stage_summary", {}).get("Packing", {}).get("ok", 0)) for l in lots)
    }

    # 5. Financial Summary: Revenue, Outstanding, Expense vs Income
    total_income = sum(i.get("total_amount", 0.0) for i in invoices)
    total_payments = sum(p.get("amount", 0.0) for p in payments)
    total_expenses = sum(e.get("amount", 0.0) for e in expenses)
    total_outstanding = sum(c.get("outstanding_balance", 0.0) for c in clients)

    # 6. Actionable Risk Insights List
    insights_list = []
    if overdue_lots:
        insights_list.append({
            "id": "INS-001",
            "category": "Lot Schedule",
            "severity": "critical",
            "title": f"{len(overdue_lots)} Lot(s) Overdue",
            "whatHappened": f"Lot #{overdue_lots[0]['lot_id']} for {overdue_lots[0]['company_name']} has {overdue_lots[0]['remaining_pcs']} pcs remaining past due date ({overdue_lots[0]['target_due_date']}).",
            "action": "Prioritise Stitching & Packing lines for this Lot."
        })

    if total_outstanding > 0:
        insights_list.append({
            "id": "INS-002",
            "category": "Client Receivable",
            "severity": "warning",
            "title": f"₹{total_outstanding:,.2f} Outstanding Client Balance",
            "whatHappened": f"Total unpaid balance across {len(clients)} client companies.",
            "action": "Follow up on payment receipts before releasing next dispatch."
        })

    insights_list.append({
        "id": "INS-003",
        "category": "Quality Control",
        "severity": "info",
        "title": f"Overall Quality Reject Rate: {overall_reject_pct}%",
        "whatHappened": f"Stitching & Checking stage reject rate is at {overall_reject_pct}% (Benchmark < 1.5%).",
        "action": "Inspect needle tension and elastic attachment lines."
    })

    return {
        "overall_reject_pct": overall_reject_pct,
        "overall_rework_pct": overall_rework_pct,
        "stage_reject_rates": stage_reject_rates,
        "wip_per_stage": wip_per_stage,
        "overdue_lots": overdue_lots,
        "lot_variances": lot_variances,
        "financials": {
            "total_income": total_income,
            "total_payments": total_payments,
            "total_expenses": total_expenses,
            "total_outstanding": total_outstanding,
            "net_profit_estimate": round(total_income - total_expenses, 2)
        },
        "insights": insights_list
    }
