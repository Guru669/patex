import uuid
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from auth import get_current_owner
from database import get_collection
from models import CompanyCreate, CompanyUpdate

router = APIRouter(prefix="/companies", tags=["Companies & Vendors"])

DEFAULT_CLIENT_COMPANIES = [
    {
        "company_id": "CMP-101",
        "name": "Apex Innerwear Wholesale Corp",
        "company_type": "CLIENT",
        "gstin": "33AAACA1234A1Z1",
        "contact_person": "Ramesh Kumar",
        "phone": "+91 98420 11223",
        "email": "ramesh@apexinnerwear.com",
        "address": "42 Wholesale Textile Market, Tiruppur, Tamil Nadu",
        "default_stitching_rate": 18.50,
        "raw_materials": {
            "Fabric (Cotton/Spandex)": {"qty": 450.0, "unit": "kg"},
            "Waistband Elastic (35mm)": {"qty": 3500.0, "unit": "m"},
            "Care & Size Label": {"qty": 12000.0, "unit": "pcs"}
        },
        "finished_goods_stock": {
            "TR-101": 1200  # pcs ready in packing
        },
        "billed_amount": 222000.0,
        "paid_amount": 180000.0,
        "outstanding_balance": 42000.0,
        "created_at": datetime.now(timezone.utc).isoformat()
    },
    {
        "company_id": "CMP-102",
        "name": "Royal Garments Distributors",
        "company_type": "CLIENT",
        "gstin": "33BBBCA5678B1Z2",
        "contact_person": "Suresh Patel",
        "phone": "+91 97890 44556",
        "email": "suresh@royalgarments.in",
        "address": "18 Commercial Road, Erode, Tamil Nadu",
        "default_stitching_rate": 22.00,
        "raw_materials": {
            "Fabric (Ribbed Cotton)": {"qty": 600.0, "unit": "kg"},
            "Outer Jacquard Elastic (40mm)": {"qty": 4200.0, "unit": "m"},
            "Brand Tag & Care Label": {"qty": 15000.0, "unit": "pcs"}
        },
        "finished_goods_stock": {
            "TR-202": 2400
        },
        "billed_amount": 316800.0,
        "paid_amount": 316800.0,
        "outstanding_balance": 0.0,
        "created_at": datetime.now(timezone.utc).isoformat()
    },
    {
        "company_id": "VND-201",
        "name": "Vardhman Sewing Threads Ltd",
        "company_type": "SUPPLIER",
        "gstin": "33CCCDD9012C1Z3",
        "contact_person": "Gokul Prasad",
        "phone": "+91 94430 88990",
        "email": "sales@vardhmanthreads.com",
        "address": "Thread Mills Zone, Coimbatore, Tamil Nadu",
        "default_stitching_rate": 0.0,
        "raw_materials": {},
        "finished_goods_stock": {},
        "billed_amount": 0.0,
        "paid_amount": 0.0,
        "outstanding_balance": 0.0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
]

@router.get("")
def list_companies(type: Optional[str] = Query(None)):
    comp_col = get_collection("companies")
    query = {}
    if type:
        query["company_type"] = type.upper()

    companies = list(comp_col.find(query, {"_id": 0}))
    if not companies and not query:
        import copy
        comp_col.insert_many(copy.deepcopy(DEFAULT_CLIENT_COMPANIES))
        companies = list(comp_col.find({}, {"_id": 0}))

    return companies

@router.get("/{company_id}")
def get_company_detail(company_id: str):
    comp_col = get_collection("companies")
    company = comp_col.find_one({"company_id": company_id}, {"_id": 0})
    if not company:
        raise HTTPException(status_code=404, detail="Company or vendor record not found")

    # Fetch associated lots, dispatches, invoices, and payments
    lots = list(get_collection("lots").find({"company_id": company_id}, {"_id": 0}))
    dispatches = list(get_collection("dispatches").find({"company_id": company_id}, {"_id": 0}))
    invoices = list(get_collection("invoices").find({"company_id": company_id}, {"_id": 0}))
    payments = list(get_collection("payments").find({"company_id": company_id}, {"_id": 0}))
    inwards = list(get_collection("inwards").find({"company_id": company_id}, {"_id": 0}))

    company["lots"] = lots
    company["dispatches"] = dispatches
    company["invoices"] = invoices
    company["payments"] = payments
    company["inwards"] = inwards

    return company

@router.post("")
def create_company(req: CompanyCreate, current_owner: dict = Depends(get_current_owner)):
    comp_col = get_collection("companies")

    prefix = "CMP" if req.company_type.upper() == "CLIENT" else "VND"
    count = comp_col.count_documents({"company_type": req.company_type.upper()}) + 101
    comp_id = f"{prefix}-{count}"

    doc = {
        "company_id": comp_id,
        "name": req.name,
        "company_type": req.company_type.upper(),
        "gstin": req.gstin or "",
        "contact_person": req.contact_person or "",
        "phone": req.phone or "",
        "email": req.email or "",
        "address": req.address or "",
        "default_stitching_rate": req.default_stitching_rate,
        "raw_materials": {},
        "finished_goods_stock": {},
        "billed_amount": 0.0,
        "paid_amount": 0.0,
        "outstanding_balance": 0.0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    comp_col.insert_one(doc)
    doc.pop("_id", None)

    # Write audit log
    get_collection("audit_logs").insert_one({
        "user": current_owner["email"],
        "action": "CREATE_COMPANY",
        "entity": "Company",
        "entity_id": comp_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "after": doc
    })

    return {"message": "Company created successfully", "company": doc}

@router.put("/{company_id}")
def update_company(company_id: str, req: CompanyUpdate, current_owner: dict = Depends(get_current_owner)):
    comp_col = get_collection("companies")
    company = comp_col.find_one({"company_id": company_id})
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    update_fields = {k: v for k, v in req.model_dump().items() if v is not None}
    if "company_type" in update_fields:
        update_fields["company_type"] = update_fields["company_type"].upper()

    comp_col.update_one({"company_id": company_id}, {"$set": update_fields})

    get_collection("audit_logs").insert_one({
        "user": current_owner["email"],
        "action": "UPDATE_COMPANY",
        "entity": "Company",
        "entity_id": company_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "before": {k: company.get(k) for k in update_fields.keys()},
        "after": update_fields
    })

    return {"message": "Company updated successfully"}
