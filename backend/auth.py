import time
from datetime import datetime, timedelta, timezone
import jwt
from passlib.context import CryptContext
from fastapi import HTTPException, Security, Depends, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from config import JWT_SECRET, JWT_ALGORITHM, JWT_EXPIRE_HOURS, OWNER_EMAIL, OWNER_PASSWORD, OWNER_NAME
from database import get_collection

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# Rate limiting storage: ip_or_email -> list of timestamps
_login_attempts = {}

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRE_HOURS)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_access_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token has expired")
    except jwt.PyJWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

def check_login_rate_limit(key: str, max_attempts: int = 5, window_seconds: int = 60):
    now = time.time()
    attempts = _login_attempts.get(key, [])
    # Filter attempts within window
    attempts = [t for t in attempts if now - t < window_seconds]
    if len(attempts) >= max_attempts:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many failed login attempts. Please wait 1 minute before trying again."
        )
    attempts.append(now)
    _login_attempts[key] = attempts

def clear_login_rate_limit(key: str):
    if key in _login_attempts:
        del _login_attempts[key]

def get_current_owner(credentials: HTTPAuthorizationCredentials = Security(security)) -> dict:
    token = credentials.credentials
    payload = decode_access_token(token)
    email = payload.get("email")
    if not email:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid auth payload")

    owners_col = get_collection("owners")
    owner = owners_col.find_one({"email": email})
    if not owner:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Owner account not found")

    owner["_id"] = str(owner.get("_id", ""))
    return owner

def seed_owner_account():
    owners_col = get_collection("owners")
    existing = owners_col.find_one({"email": OWNER_EMAIL})
    if not existing:
        # Seed owner account
        hashed_pwd = hash_password(OWNER_PASSWORD)
        owner_doc = {
            "email": OWNER_EMAIL,
            "password": hashed_pwd,
            "name": OWNER_NAME,
            "role": "OWNER",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        owners_col.insert_one(owner_doc)
        print(f"[Seed] Owner account initialized: {OWNER_EMAIL}")
    else:
        # Ensure password matches env if needed
        print(f"[Seed] Owner account exists: {OWNER_EMAIL}")
