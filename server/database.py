from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, IndexModel
import os
from dotenv import load_dotenv

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
DATABASE_NAME = os.getenv("DATABASE_NAME", "gita_vani_db")

class Database:
    client: AsyncIOMotorClient = None

db = Database()

async def get_database():
    return db.client[DATABASE_NAME]

async def connect_to_mongo():
    """Connect to MongoDB"""
    db.client = AsyncIOMotorClient(MONGODB_URL)
    print(f"Connected to MongoDB at {MONGODB_URL}")

    # Create indexes
    database = await get_database()

    # Users collection indexes
    users_collection = database.users
    await users_collection.create_index([("email", ASCENDING)], unique=True)
    await users_collection.create_index([("username", ASCENDING)], unique=True)

    # Chat history collection indexes
    chats_collection = database.chat_history
    await chats_collection.create_index([("user_id", ASCENDING)])
    await chats_collection.create_index([("created_at", ASCENDING)])

    # Telugu translations collection indexes
    telugu_collection = database.telugu_translations
    await telugu_collection.create_index([("verse_id", ASCENDING)], unique=True)

    print("Database indexes created successfully")

async def close_mongo_connection():
    """Close MongoDB connection"""
    if db.client:
        db.client.close()
        print("Closed MongoDB connection")
