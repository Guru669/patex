import logging
import pymongo
import mongomock
from config import MONGODB_URI, DB_NAME

logger = logging.getLogger("patex_erp")

_db_client = None
_db = None

def get_database():
    global _db_client, _db
    if _db is not None:
        return _db

    try:
        # Try connecting to real MongoDB instance with 1.5 second timeout
        client = pymongo.MongoClient(MONGODB_URI, serverSelectionTimeoutMS=1500)
        client.admin.command('ping')
        logger.info("Connected to real MongoDB instance successfully.")
        _db_client = client
        _db = client[DB_NAME]
    except Exception as e:
        logger.warning(f"Real MongoDB connection failed ({e}). Falling back to in-memory mongomock database.")
        client = mongomock.MongoClient()
        _db_client = client
        _db = client[DB_NAME]

    return _db

def get_collection(name: str):
    db = get_database()
    return db[name]
