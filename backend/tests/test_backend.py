import os
import sys

# Remove any conflicting global package paths if present
sys.path = [p for p in sys.path if "PythonPackages" not in p]
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from fastapi.testclient import TestClient
from main import app
from database import get_collection

client = TestClient(app)

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ONLINE"

def test_login_and_auth():
    # Test seeded owner login
    response = client.post("/api/auth/login", json={"email": "guru3110@gmail.com", "password": "password123"})
    assert response.status_code == 200
    data = response.json()
    assert "token" in data
    assert data["owner"]["email"] == "guru3110@gmail.com"

    token = data["token"]
    headers = {"Authorization": f"Bearer {token}"}

    me_res = client.get("/api/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["owner"]["email"] == "guru3110@gmail.com"

def test_products_config():
    response = client.get("/api/products")
    assert response.status_code == 200
    data = response.json()
    assert data["product_type"] == "TRUNKS (Men's Innerwear)"
    assert len(data["default_sizes"]) >= 6
    assert len(data["styles"]) >= 1

def test_companies_flow():
    # Get auth token
    res = client.post("/api/auth/login", json={"email": "guru3110@gmail.com", "password": "password123"})
    headers = {"Authorization": f"Bearer {res.json()['token']}"}

    # Create new client company
    comp_data = {
        "name": "Test Mill Corp",
        "company_type": "CLIENT",
        "gstin": "33TEST1234A1Z1",
        "phone": "+91 90000 00000",
        "default_stitching_rate": 20.0
    }
    create_res = client.post("/api/companies", json=comp_data, headers=headers)
    assert create_res.status_code == 200
    comp_id = create_res.json()["company"]["company_id"]
    assert comp_id.startswith("CMP-")

    # List companies
    list_res = client.get("/api/companies?type=CLIENT")
    assert list_res.status_code == 200
    assert any(c["company_id"] == comp_id for c in list_res.json())

def test_inward_grn_and_stock_ledger():
    res = client.post("/api/auth/login", json={"email": "guru3110@gmail.com", "password": "password123"})
    headers = {"Authorization": f"Bearer {res.json()['token']}"}

    # Record inward GRN
    inward_payload = {
        "company_id": "CMP-101",
        "challan_no": "TEST-CHAL-99",
        "challan_date": "2026-10-23",
        "items": [
            {
                "material_type": "Fabric (Cotton/Spandex)",
                "unit": "kg",
                "received_qty": 200.0,
                "accepted_qty": 195.0,
                "damaged_qty": 5.0
            }
        ],
        "idempotency_key": "IDEM-TEST-KEY-001"
    }

    inward_res = client.post("/api/inward", json=inward_payload, headers=headers)
    assert inward_res.status_code == 200
    grn = inward_res.json()["inward"]
    assert grn["status"] == "CONFIRMED"

    # Test Idempotency / Duplicate Challan Prevention
    dup_res = client.post("/api/inward", json=inward_payload, headers=headers)
    assert dup_res.status_code in [200, 400]

def test_lot_creation_and_material_issue():
    res = client.post("/api/auth/login", json={"email": "guru3110@gmail.com", "password": "password123"})
    headers = {"Authorization": f"Bearer {res.json()['token']}"}

    lot_payload = {
        "company_id": "CMP-101",
        "style_code": "TR-101",
        "style_name": "Classic Cotton Inner Elastic Trunk",
        "size_breakup": [
            {"size": "80 cm (M)", "qty_pcs": 600},
            {"size": "85 cm (L)", "qty_pcs": 600}
        ],
        "target_due_date": "2026-11-30",
        "stitching_rate_per_piece": 18.50
    }

    lot_res = client.post("/api/lots", json=lot_payload, headers=headers)
    assert lot_res.status_code == 200
    lot = lot_res.json()["lot"]
    assert lot["total_requested_pcs"] == 1200
    assert lot["total_requested_dz"] == 100.0

    # Issue material to lot
    issue_payload = {
        "lot_id": lot["lot_id"],
        "items": [
            {"material_type": "Fabric (Cotton/Spandex)", "unit": "kg", "issued_qty": 96.0}
        ]
    }
    issue_res = client.post(f"/api/lots/{lot['lot_id']}/issue-material", json=issue_payload, headers=headers)
    assert issue_res.status_code == 200
    assert "material_variance" in issue_res.json()

def test_production_stage_quantity_limits():
    res = client.post("/api/auth/login", json={"email": "guru3110@gmail.com", "password": "password123"})
    headers = {"Authorization": f"Bearer {res.json()['token']}"}

    # Log cutting stage
    stage_payload = {
        "lot_id": "LOT-2026-001",
        "stage_name": "Cutting",
        "date": "2026-10-23",
        "qty_in": 1200,
        "qty_ok": 1200,
        "rework_qty": 0,
        "reject_qty": 0
    }
    stg_res = client.post("/api/production/stage", json=stage_payload, headers=headers)
    assert stg_res.status_code == 200

    # Attempt over-pass into Stitching (exceeding Cutting OK pcs)
    invalid_stage = {
        "lot_id": "LOT-2026-001",
        "stage_name": "Stitching",
        "date": "2026-10-23",
        "qty_in": 90000, # Excessively high
        "qty_ok": 90000,
        "rework_qty": 0,
        "reject_qty": 0
    }
    invalid_res = client.post("/api/production/stage", json=invalid_stage, headers=headers)
    assert invalid_res.status_code == 400

def test_dispatch_overdispatch_prevention():
    res = client.post("/api/auth/login", json={"email": "guru3110@gmail.com", "password": "password123"})
    headers = {"Authorization": f"Bearer {res.json()['token']}"}

    invalid_dispatch = {
        "lot_id": "LOT-2026-001",
        "company_id": "CMP-101",
        "delivery_challan_no": "DC-INVALID-99",
        "dispatch_date": "2026-10-23",
        "items": [
            {"size": "80 cm (M)", "qty_pcs": 999999}
        ]
    }
    over_res = client.post("/api/dispatch", json=invalid_dispatch, headers=headers)
    assert over_res.status_code == 400

def test_insights_and_reports():
    res = client.get("/api/insights")
    assert res.status_code == 200
    data = res.json()
    assert "overall_reject_pct" in data
    assert "financials" in data

    rep_res = client.get("/api/reports/stock-ledger")
    assert rep_res.status_code == 200
