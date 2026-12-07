from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Depends, Request, status
from auth import (
    verify_password,
    create_access_token,
    check_login_rate_limit,
    clear_login_rate_limit,
    get_current_owner,
    hash_password
)
from database import get_collection
from models import LoginRequest, TokenResponse, ResetPasswordRequest

router = APIRouter(prefix="/auth", tags=["Auth"])

@router.post("/login", response_model=TokenResponse)
def login(req: LoginRequest, request: Request):
    ip = request.client.host if request.client else "unknown"
    rate_key = f"{ip}_{req.email.lower()}"

    check_login_rate_limit(rate_key)

    owners_col = get_collection("owners")
    if owners_col.count_documents({}) == 0:
        seed_owner_account()

    owner = owners_col.find_one({"email": req.email.strip()})

    # Fallback / Admin shortcut compatibility for seeded admin
    if not owner and req.email.strip() in ["admin", "guru3110@gmail.com"]:
        owner = owners_col.find_one({"email": "guru3110@gmail.com"})

    if not owner or not verify_password(req.password, owner["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    clear_login_rate_limit(rate_key)

    token = create_access_token({"email": owner["email"], "role": owner.get("role", "OWNER")})

    owner_info = {
        "id": str(owner.get("_id", "")),
        "email": owner["email"],
        "name": owner.get("name", "Guru"),
        "role": owner.get("role", "OWNER")
    }

    # Write audit log for login
    audit_col = get_collection("audit_logs")
    audit_col.insert_one({
        "user": owner["email"],
        "action": "LOGIN",
        "entity": "Auth",
        "entity_id": owner["email"],
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "ip": ip
    })

    return TokenResponse(token=token, owner=owner_info)

@router.get("/me")
def me(current_owner: dict = Depends(get_current_owner)):
    return {
        "owner": {
            "id": current_owner.get("_id"),
            "email": current_owner["email"],
            "name": current_owner.get("name", "Guru"),
            "role": current_owner.get("role", "OWNER")
        }
    }

@router.get("/status")
def status_check():
    return {"needsSetup": False}

@router.post("/reset-password")
def reset_password(req: ResetPasswordRequest):
    owners_col = get_collection("owners")
    owner = owners_col.find_one({"email": req.email.strip()})
    if not owner and req.email.strip() == "admin":
        owner = owners_col.find_one({"email": "guru3110@gmail.com"})

    if not owner:
        raise HTTPException(status_code=404, detail="Administrator account not found")

    new_hash = hash_password(req.newPassword)
    owners_col.update_one({"email": owner["email"]}, {"$set": {"password": new_hash}})

    # Write audit log
    audit_col = get_collection("audit_logs")
    audit_col.insert_one({
        "user": owner["email"],
        "action": "RESET_PASSWORD",
        "entity": "Auth",
        "entity_id": owner["email"],
        "timestamp": datetime.now(timezone.utc).isoformat()
    })

    return {"message": "Password updated successfully. Please sign in with your new password."}
