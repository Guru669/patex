import os
from dotenv import load_dotenv

load_dotenv()

PORT = int(os.getenv("PORT", "8000"))
HOST = os.getenv("HOST", "127.0.0.1")
MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017/patex_erp")
DB_NAME = os.getenv("DB_NAME", "patex_erp")
JWT_SECRET = os.getenv("JWT_SECRET", "patex_super_secret_jwt_key_2026_trunks_erp")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_HOURS = 72

OWNER_EMAIL = os.getenv("OWNER_EMAIL", "guru3110@gmail.com")
OWNER_PASSWORD = os.getenv("OWNER_PASSWORD", "password123")
OWNER_NAME = os.getenv("OWNER_NAME", "Guru")
