import logging
import asyncio
from typing import Optional
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings


logger = logging.getLogger("marketmind.db")

class InMemoryCollection:
    """Mock MongoDB collection that runs in-memory for zero-dependency local runs."""
    def __init__(self, name):
        self.name = name
        self._data = []
        self._counter = 1

    async def insert_one(self, document):
        if "_id" not in document:
            document["_id"] = str(self._counter)
            self._counter += 1
        self._data.append(document.copy())
        return type("InsertResult", (object,), {"inserted_id": document["_id"]})()

    async def find_one(self, query):
        for doc in self._data:
            match = True
            for k, v in query.items():
                if k == "_id" and str(doc.get("_id")) == str(v):
                    continue
                if doc.get(k) != v:
                    match = False
                    break
            if match:
                return doc.copy()
        return None

    def find(self, query=None):
        query = query or {}
        results = []
        for doc in self._data:
            match = True
            for k, v in query.items():
                if k == "_id" and str(doc.get("_id")) == str(v):
                    continue
                # Handle simple list queries
                if isinstance(v, dict) and "$in" in v:
                    if doc.get(k) not in v["$in"]:
                        match = False
                        break
                elif doc.get(k) != v:
                    match = False
                    break
            if match:
                results.append(doc.copy())
        
        class Cursor:
            def __init__(self, data):
                self.data = data
            async def to_list(self, length=None):
                if length:
                    return self.data[:length]
                return self.data
            def sort(self, *args, **kwargs):
                # Simple sort mock: usually sorting by id descending
                self.data = sorted(self.data, key=lambda x: x.get("_id", ""), reverse=True)
                return self
        return Cursor(results)

    async def update_one(self, query, update, upsert=False):
        doc = await self.find_one(query)
        if not doc:
            if upsert:
                new_doc = query.copy()
                # Apply set modifiers
                if "$set" in update:
                    new_doc.update(update["$set"])
                await self.insert_one(new_doc)
                return type("UpdateResult", (object,), {"modified_count": 1, "matched_count": 0})()
            return type("UpdateResult", (object,), {"modified_count": 0, "matched_count": 0})()

        # Apply modifiers
        set_fields = update.get("$set", {})
        push_fields = update.get("$push", {})
        
        for k, v in set_fields.items():
            doc[k] = v
        for k, v in push_fields.items():
            if k not in doc:
                doc[k] = []
            if isinstance(doc[k], list):
                doc[k].append(v)
                
        # Save back
        for i, existing in enumerate(self._data):
            if existing["_id"] == doc["_id"]:
                self._data[i] = doc.copy()
                break
        return type("UpdateResult", (object,), {"modified_count": 1, "matched_count": 1})()

    async def delete_one(self, query):
        doc = await self.find_one(query)
        if doc:
            self._data = [d for d in self._data if d["_id"] != doc["_id"]]
            return type("DeleteResult", (object,), {"deleted_count": 1})()
        return type("DeleteResult", (object,), {"deleted_count": 0})()

    async def delete_many(self, query):
        count = 0
        docs_to_delete = await self.find(query).to_list()
        ids_to_delete = {d["_id"] for d in docs_to_delete}
        self._data = [d for d in self._data if d["_id"] not in ids_to_delete]
        return type("DeleteResult", (object,), {"deleted_count": len(ids_to_delete)})()

    async def count_documents(self, query):
        cursor = self.find(query)
        items = await cursor.to_list()
        return len(items)

class InMemoryDatabase:
    """Mock MongoDB database client for local development without DB dependencies."""
    def __init__(self):
        self._collections = {}

    def __getitem__(self, name):
        if name not in self._collections:
            self._collections[name] = InMemoryCollection(name)
        return self._collections[name]

class DatabaseManager:
    client: Optional[AsyncIOMotorClient] = None
    db = None

    def connect(self):
        try:
            # Eagerly check connection using synchronous MongoClient
            from pymongo import MongoClient
            test_client = MongoClient(settings.MONGODB_URI, serverSelectionTimeoutMS=1000)
            test_client.admin.command('ping')
            test_client.close()
            
            # If ping passes, configure the async motor client
            self.client = AsyncIOMotorClient(settings.MONGODB_URI)
            self.db = self.client[settings.DATABASE_NAME]
            logger.info("Successfully connected to MongoDB at %s", settings.MONGODB_URI)
        except Exception as e:
            logger.warning("Failed to connect to MongoDB, falling back to In-Memory DB: %s", str(e))
            self.db = InMemoryDatabase()


    def get_db(self):
        if self.db is None:
            self.connect()
        return self.db

db_manager = DatabaseManager()

# Dependency for routes
def get_db():
    return db_manager.get_db()
