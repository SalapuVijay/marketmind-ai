import json
import logging
from typing import Dict, List
from fastapi import WebSocket

logger = logging.getLogger("marketmind.websockets")

class ConnectionManager:
    def __init__(self):
        # Maps run_id -> List of WebSockets
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, run_id: str):
        await websocket.accept()
        if run_id not in self.active_connections:
            self.active_connections[run_id] = []
        self.active_connections[run_id].append(websocket)
        logger.info("WebSocket connected for run: %s. Total connections: %d", run_id, len(self.active_connections[run_id]))

    def disconnect(self, websocket: WebSocket, run_id: str):
        if run_id in self.active_connections:
            if websocket in self.active_connections[run_id]:
                self.active_connections[run_id].remove(websocket)
                logger.info("WebSocket disconnected for run: %s", run_id)
            if not self.active_connections[run_id]:
                del self.active_connections[run_id]

    async def send_personal_message(self, message: dict, websocket: WebSocket):
        await websocket.send_json(message)

    async def broadcast_to_run(self, run_id: str, message: dict):
        if run_id in self.active_connections:
            # Create a copy of the list to prevent modification during iteration
            connections = list(self.active_connections[run_id])
            for connection in connections:
                try:
                    await connection.send_json(message)
                except Exception as e:
                    logger.warning("Error broadcasting to socket on run %s: %s. Removing socket.", run_id, str(e))
                    self.disconnect(connection, run_id)

ws_manager = ConnectionManager()
