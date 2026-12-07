from fastapi import APIRouter
from database import get_collection

router = APIRouter(prefix="/audit", tags=["Append-Only Audit Trail"])

@router.get("")
def list_audit_logs():
    audit_col = get_collection("audit_logs")
    logs = list(audit_col.find({}, {"_id": 0}).sort("timestamp", -1))
    return logs
