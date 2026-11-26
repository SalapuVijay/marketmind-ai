import logging
from typing import Optional
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings

logger = logging.getLogger("marketmind.db")


class InMemoryCollection:
    """Mock MongoDB collection that runs in-memory for zero-dependency local runs."""

    def __init__(self, name: str):
        self.name = name
        self._data = []
        self._counter = 1

    async def insert_one(self, document: dict):
        doc_copy = document.copy()
        if "_id" not in doc_copy:
            doc_copy["_id"] = str(self._counter)
            self._counter += 1
        self._data.append(doc_copy)
        return type("InsertResult", (object,), {"inserted_id": doc_copy["_id"]})()

    async def find_one(self, query: dict):
        for doc in self._data:
            if self._matches(doc, query):
                return doc.copy()
        return None

    @staticmethod
    def _matches(doc: dict, query: dict) -> bool:
        for k, v in query.items():
            if k == "_id" and str(doc.get("_id")) == str(v):
                continue
            if isinstance(v, dict) and "$in" in v:
                if doc.get(k) not in v["$in"]:
                    return False
            elif doc.get(k) != v:
                return False
        return True

    def find(self, query: Optional[dict] = None):
        query = query or {}
        results = [doc.copy() for doc in self._data if self._matches(doc, query)]

        class Cursor:
            def __init__(self, data):
                self.data = data

            async def to_list(self, length=None):
                if length:
                    return self.data[:length]
                return self.data

            def sort(self, key_or_list, direction=None):
                if isinstance(key_or_list, list) and key_or_list:
                    field, dir_val = key_or_list[0]
                elif isinstance(key_or_list, str):
                    field = key_or_list
                    dir_val = direction if direction is not None else 1
                else:
                    field, dir_val = "_id", -1

                reverse = dir_val == -1
                self.data = sorted(
                    self.data,
                    key=lambda x: str(x.get(field, "")),
                    reverse=reverse,
                )
                return self

        return Cursor(results)

    @staticmethod
    def _apply_modifiers(doc: dict, update: dict):
        for k, v in update.get("$set", {}).items():
            doc[k] = v

        for k, v in update.get("$push", {}).items():
            if k not in doc or not isinstance(doc[k], list):
                doc[k] = []
            doc[k].append(v)

        for k, v in update.get("$addToSet", {}).items():
            if k not in doc or not isinstance(doc[k], list):
                doc[k] = []
            if isinstance(v, dict) and "$each" in v:
                for item in v["$each"]:
                    if item not in doc[k]:
                        doc[k].append(item)
            elif v not in doc[k]:
                doc[k].append(v)

        for k, v in update.get("$pull", {}).items():
            if k in doc and isinstance(doc[k], list):
                doc[k] = [item for item in doc[k] if item != v]

    async def update_one(self, query: dict, update: dict, upsert: bool = False):
        doc = await self.find_one(query)
        if not doc:
            if upsert:
                new_doc = query.copy()
                self._apply_modifiers(new_doc, update)
                await self.insert_one(new_doc)
                return type("UpdateResult", (object,), {"modified_count": 1, "matched_count": 0})()
            return type("UpdateResult", (object,), {"modified_count": 0, "matched_count": 0})()

        self._apply_modifiers(doc, update)

        for i, existing in enumerate(self._data):
            if existing["_id"] == doc["_id"]:
                self._data[i] = doc.copy()
                break
        return type("UpdateResult", (object,), {"modified_count": 1, "matched_count": 1})()

    async def delete_one(self, query: dict):
        doc = await self.find_one(query)
        if doc:
            self._data = [d for d in self._data if d["_id"] != doc["_id"]]
            return type("DeleteResult", (object,), {"deleted_count": 1})()
        return type("DeleteResult", (object,), {"deleted_count": 0})()

    async def delete_many(self, query: dict):
        docs_to_delete = await self.find(query).to_list()
        ids_to_delete = {d["_id"] for d in docs_to_delete}
        self._data = [d for d in self._data if d["_id"] not in ids_to_delete]
        return type("DeleteResult", (object,), {"deleted_count": len(ids_to_delete)})()

    async def count_documents(self, query: dict):
        cursor = self.find(query)
        items = await cursor.to_list()
        return len(items)


class InMemoryDatabase:
    """Mock MongoDB database client for local development without DB dependencies."""

    def __init__(self):
        self._collections = {}

    def __getitem__(self, name: str):
        if name not in self._collections:
            self._collections[name] = InMemoryCollection(name)
        return self._collections[name]


class DatabaseManager:
    client: Optional[AsyncIOMotorClient] = None
    db = None
    mode: str = "uninitialized"

    def connect(self):
        try:
            from pymongo import MongoClient

            kwargs = {"serverSelectionTimeoutMS": 5000}
            if settings.MONGODB_URI.startswith("mongodb+srv://"):
                try:
                    import certifi
                    kwargs["tlsCAFile"] = certifi.where()
                except ImportError:
                    pass

            test_client = MongoClient(settings.MONGODB_URI, **kwargs)
            test_client.admin.command("ping")
            test_client.close()

            motor_kwargs = {}
            if "tlsCAFile" in kwargs:
                motor_kwargs["tlsCAFile"] = kwargs["tlsCAFile"]

            self.client = AsyncIOMotorClient(settings.MONGODB_URI, **motor_kwargs)
            self.db = self.client[settings.DATABASE_NAME]
            self.mode = "mongodb"
            logger.info("Successfully connected to MongoDB (%s)", settings.DATABASE_NAME)
        except Exception as e:
            logger.warning("Failed to connect to MongoDB, falling back to In-Memory DB: %s", str(e))
            self.db = InMemoryDatabase()
            self.mode = "in_memory"

    def get_db(self):
        if self.db is None:
            self.connect()
        return self.db


db_manager = DatabaseManager()


def get_db():
    return db_manager.get_db()
