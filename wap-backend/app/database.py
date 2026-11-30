"""Postgres document store — primary data store for all backend operations.

Every collection is a table of `(id text, doc jsonb)` rows (see supabase/migrations).
Works with Supabase Postgres or any Postgres 15+.
"""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from psycopg import sql
from psycopg.rows import tuple_row
from psycopg.types.json import Jsonb, set_json_dumps
from psycopg_pool import ConnectionPool

from app.config import settings

# Stored docs may hold datetimes or enums from routers; store them as strings.
set_json_dumps(lambda obj: json.dumps(obj, default=str))


def _utcnow_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class DatabaseService:
    """Service for Postgres document operations."""

    TABLES = (
        "profiles",
        "conversations",
        "messages",
        "swap_requests",
        "blocks",
        "reports",
        "points_transactions",
        "skills",
        "reviews",
        "notifications",
    )

    def __init__(self, database_url: Optional[str] = None) -> None:
        url = database_url or settings.database_url
        if not url:
            raise RuntimeError("DATABASE_URL is not set. Use the Supabase connection string.")
        # prepare_threshold=None keeps us compatible with Supabase's transaction pooler.
        self._pool = ConnectionPool(
            url,
            min_size=1,
            max_size=settings.database_pool_size,
            kwargs={"autocommit": True, "prepare_threshold": None, "row_factory": tuple_row},
            open=True,
        )

    # ── Low-level helpers ─────────────────────────────────────────────────────

    def _execute(self, query, params=()) -> List[tuple]:
        with self._pool.connection() as conn:
            cur = conn.execute(query, params)
            return cur.fetchall() if cur.description else []

    def _rowcount(self, query, params=()) -> int:
        with self._pool.connection() as conn:
            return conn.execute(query, params).rowcount

    def _get(self, table: str, doc_id: str) -> Optional[Dict[str, Any]]:
        rows = self._execute(
            sql.SQL("SELECT doc FROM {} WHERE id = %s").format(sql.Identifier(table)), (doc_id,)
        )
        return rows[0][0] if rows else None

    def _insert(self, table: str, doc: Dict[str, Any]) -> Dict[str, Any]:
        self._execute(
            sql.SQL("INSERT INTO {} (id, doc) VALUES (%s, %s)").format(sql.Identifier(table)),
            (doc["id"], Jsonb(doc)),
        )
        return doc

    def _put(self, table: str, doc: Dict[str, Any]) -> Dict[str, Any]:
        self._execute(
            sql.SQL(
                "INSERT INTO {} (id, doc) VALUES (%s, %s)"
                " ON CONFLICT (id) DO UPDATE SET doc = EXCLUDED.doc"
            ).format(sql.Identifier(table)),
            (doc["id"], Jsonb(doc)),
        )
        return doc

    def _merge(self, table: str, doc_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Shallow-merge `data` into a doc. Returns the merged doc, or None if missing."""
        rows = self._execute(
            sql.SQL("UPDATE {} SET doc = doc || %s WHERE id = %s RETURNING doc").format(
                sql.Identifier(table)
            ),
            (Jsonb(data), doc_id),
        )
        return rows[0][0] if rows else None

    def _delete(self, table: str, doc_id: str) -> int:
        return self._rowcount(
            sql.SQL("DELETE FROM {} WHERE id = %s").format(sql.Identifier(table)), (doc_id,)
        )

    def _find(
        self,
        table: str,
        match: Dict[str, Any],
        order_by: Optional[str] = "created_at",
        limit: Optional[int] = None,
        before: Optional[tuple] = None,
    ) -> List[Dict[str, Any]]:
        """Return docs containing `match` (jsonb @>), newest first by `order_by`.

        `before` is an optional (field, value) pair for cursor pagination.
        """
        query = sql.SQL("SELECT doc FROM {} WHERE doc @> %s").format(sql.Identifier(table))
        params: List[Any] = [Jsonb(match)]
        if before:
            query += sql.SQL(" AND doc->>{} < %s").format(sql.Literal(before[0]))
            params.append(before[1])
        if order_by:
            query += sql.SQL(" ORDER BY doc->>{} DESC").format(sql.Literal(order_by))
        if limit is not None:
            query += sql.SQL(" LIMIT %s")
            params.append(limit)
        return [r[0] for r in self._execute(query, params)]

    def _exists(self, table: str, match: Dict[str, Any]) -> bool:
        rows = self._execute(
            sql.SQL("SELECT 1 FROM {} WHERE doc @> %s LIMIT 1").format(sql.Identifier(table)),
            (Jsonb(match),),
        )
        return bool(rows)

    def _delete_matching(self, table: str, match: Dict[str, Any]) -> int:
        return self._rowcount(
            sql.SQL("DELETE FROM {} WHERE doc @> %s").format(sql.Identifier(table)),
            (Jsonb(match),),
        )

    def ping(self) -> bool:
        self._execute("SELECT 1")
        return True

    # ── Profiles ──────────────────────────────────────────────────────────────

    def create_profile(self, uid: str, profile_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a new profile document."""
        now = _utcnow_iso()
        doc = {"id": uid, "uid": uid, "created_at": now, "updated_at": now, **profile_data}
        return self._insert("profiles", doc)

    def get_profile(self, uid: str) -> Optional[Dict[str, Any]]:
        """Fetch a profile by UID. Returns None if not found."""
        return self._get("profiles", uid)

    def update_profile(self, uid: str, profile_data: Dict[str, Any]) -> Dict[str, Any]:
        """Partially update an existing profile (merge patch)."""
        profile_data["updated_at"] = _utcnow_iso()
        merged = self._merge("profiles", uid, {**profile_data, "id": uid, "uid": uid})
        if merged is None:
            raise KeyError(f"Profile {uid} not found")
        return merged

    def upsert_profile(self, uid: str, profile_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create or update a profile."""
        existing = self.get_profile(uid)
        now = _utcnow_iso()

        if existing:
            profile_data["updated_at"] = now
            profile_data.setdefault("created_at", existing.get("created_at", now))
        else:
            profile_data["created_at"] = now
            profile_data["updated_at"] = now

        return self._put("profiles", {"id": uid, "uid": uid, **profile_data})

    def delete_profile(self, uid: str) -> bool:
        """Delete a profile. Returns True on success."""
        self._delete("profiles", uid)
        return True

    def list_profiles(self, limit: int = 100) -> List[Dict[str, Any]]:
        """List profiles (up to limit)."""
        return self._find("profiles", {}, limit=limit)

    def get_profile_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        """Query profiles by email address."""
        items = self._find("profiles", {"email": email}, order_by=None, limit=1)
        return items[0] if items else None

    # ── Conversations ─────────────────────────────────────────────────────────

    def create_conversation(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a new conversation. Returns doc with generated id."""
        conv_id = str(uuid.uuid4())
        now = _utcnow_iso()
        doc = {
            "id": conv_id,
            "conversation_id": conv_id,
            "created_at": now,
            "updated_at": now,
            **data,
        }
        return self._insert("conversations", doc)

    def get_conversation(self, conversation_id: str) -> Optional[Dict[str, Any]]:
        """Fetch a conversation by ID. Returns None if not found."""
        return self._get("conversations", conversation_id)

    def update_conversation(self, conversation_id: str, update_data: Dict[str, Any]) -> Dict[str, Any]:
        """Merge-update a conversation document."""
        update_data["updated_at"] = _utcnow_iso()
        merged = self._merge("conversations", conversation_id, update_data)
        if merged is None:
            raise KeyError(f"Conversation {conversation_id} not found")
        return merged

    def query_conversations_for_user(self, uid: str) -> List[Dict[str, Any]]:
        """Return all conversations where uid is a participant."""
        return self._find("conversations", {"participant_uids": [uid]}, order_by=None)

    def delete_conversation(self, conversation_id: str) -> None:
        """Delete a conversation document."""
        self._delete("conversations", conversation_id)

    # ── Messages ──────────────────────────────────────────────────────────────

    def create_message(self, conversation_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a message in a conversation."""
        doc = {"id": str(uuid.uuid4()), "conversation_id": conversation_id, **data}
        return self._insert("messages", doc)

    def get_messages(
        self, conversation_id: str, limit: int = 50, before: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """Fetch messages for a conversation, newest first. Optional cursor via `before` (ISO timestamp)."""
        return self._find(
            "messages",
            {"conversation_id": conversation_id},
            order_by="sent_at",
            limit=limit,
            before=("sent_at", before) if before else None,
        )

    def get_all_messages_in_conversation(self, conversation_id: str) -> List[Dict[str, Any]]:
        """Return all messages in a conversation (used for mark-read)."""
        return self._find("messages", {"conversation_id": conversation_id}, order_by=None)

    def update_message(self, conversation_id: str, message_id: str, data: Dict[str, Any]) -> None:
        """Merge-update a single message."""
        self._merge("messages", message_id, data)

    def delete_messages_for_conversation(self, conversation_id: str) -> int:
        """Delete all messages in a conversation. Returns count deleted."""
        return self._delete_matching("messages", {"conversation_id": conversation_id})

    # ── Swap Requests ─────────────────────────────────────────────────────────

    def create_swap_request(self, requester_uid: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a swap request."""
        now = _utcnow_iso()
        doc = {
            "id": str(uuid.uuid4()),
            "uid": requester_uid,
            "created_at": now,
            "updated_at": now,
            **data,
        }
        return self._insert("swap_requests", doc)

    def get_swap_request_by_id(self, request_id: str) -> Optional[Dict[str, Any]]:
        """Fetch a swap request by its ID."""
        return self._get("swap_requests", request_id)

    def update_swap_request(
        self, request_id: str, requester_uid: str, update_data: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Merge-update a swap request."""
        update_data["updated_at"] = _utcnow_iso()
        merged = self._merge("swap_requests", request_id, {**update_data, "uid": requester_uid})
        if merged is None:
            raise KeyError(f"Swap request {request_id} not found")
        return merged

    def query_outgoing_requests(
        self, requester_uid: str, status: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """Requests sent BY requester_uid."""
        match = {"requester_uid": requester_uid}
        if status:
            match["status"] = status
        return self._find("swap_requests", match)

    def query_incoming_requests(
        self, recipient_uid: str, status: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """Requests received BY recipient_uid."""
        match = {"recipient_uid": recipient_uid}
        if status:
            match["status"] = status
        return self._find("swap_requests", match)

    def check_pending_request_exists(self, requester_uid: str, recipient_uid: str) -> bool:
        """Return True if a pending request already exists from requester → recipient."""
        return self._exists(
            "swap_requests",
            {"requester_uid": requester_uid, "recipient_uid": recipient_uid, "status": "pending"},
        )

    def delete_swap_request(self, request_id: str, requester_uid: str) -> None:
        """Delete a swap request document."""
        self._delete("swap_requests", request_id)

    # ── Blocks ────────────────────────────────────────────────────────────────

    def create_block(self, blocker_uid: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a block record."""
        doc = {"id": str(uuid.uuid4()), "uid": blocker_uid, "created_at": _utcnow_iso(), **data}
        return self._insert("blocks", doc)

    def get_block(self, blocker_uid: str, blocked_uid: str) -> Optional[Dict[str, Any]]:
        """Fetch a specific block record."""
        items = self._find(
            "blocks", {"blocker_uid": blocker_uid, "blocked_uid": blocked_uid}, order_by=None, limit=1
        )
        return items[0] if items else None

    def delete_block(self, block_id: str, blocker_uid: str) -> None:
        """Delete a block record."""
        self._delete("blocks", block_id)

    def list_blocks_by_user(self, blocker_uid: str) -> List[Dict[str, Any]]:
        """List all blocks created by blocker_uid."""
        return self._find("blocks", {"blocker_uid": blocker_uid})

    def check_blocked(self, uid1: str, uid2: str) -> bool:
        """Return True if uid1 has blocked uid2 OR uid2 has blocked uid1."""
        return self.get_block(uid1, uid2) is not None or self.get_block(uid2, uid1) is not None

    # ── Reports ───────────────────────────────────────────────────────────────

    def create_report(self, reporter_uid: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a user report."""
        doc = {"id": str(uuid.uuid4()), "uid": reporter_uid, "created_at": _utcnow_iso(), **data}
        return self._insert("reports", doc)

    def list_user_reports(self, reporter_uid: str) -> List[Dict[str, Any]]:
        """List all reports filed by reporter_uid."""
        return self._find("reports", {"reporter_uid": reporter_uid})

    # ── Points / Credits ─────────────────────────────────────────────────────

    def create_points_transaction(self, uid: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a points/credits transaction record."""
        doc = {"id": str(uuid.uuid4()), "uid": uid, "created_at": _utcnow_iso(), **data}
        return self._insert("points_transactions", doc)

    def get_points_balance(self, uid: str) -> Dict[str, int]:
        """Calculate current points and credits balance for a user."""
        total_points = 0
        total_credits = 0
        for item in self._find("points_transactions", {"uid": uid}, order_by=None):
            if item.get("type") == "earned":
                total_points += item.get("points", 0)
                total_credits += item.get("credits", 0)
            elif item.get("type") == "spent":
                total_points -= item.get("points", 0)
                total_credits -= item.get("credits", 0)
        return {"points": max(total_points, 0), "credits": max(total_credits, 0)}

    def get_points_history(self, uid: str, limit: int = 50) -> List[Dict[str, Any]]:
        """Get transaction history for a user, newest first."""
        return self._find("points_transactions", {"uid": uid}, limit=limit)

    # ── Skills ────────────────────────────────────────────────────────────────

    def create_skill(self, uid: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a skill document."""
        now = _utcnow_iso()
        doc = {
            "id": str(uuid.uuid4()),
            "posted_by": uid,
            "created_at": now,
            "updated_at": now,
            **data,
        }
        return self._insert("skills", doc)

    def get_skill(self, skill_id: str, posted_by: str) -> Optional[Dict[str, Any]]:
        """Fetch a skill by ID, scoped to its poster."""
        doc = self._get("skills", skill_id)
        return doc if doc and doc.get("posted_by") == posted_by else None

    def get_skills_by_user(self, uid: str) -> List[Dict[str, Any]]:
        """List all skills posted by a user."""
        return self._find("skills", {"posted_by": uid})

    def update_skill(self, skill_id: str, posted_by: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Partially update an existing skill document."""
        if self.get_skill(skill_id, posted_by) is None:
            return None
        return self._merge("skills", skill_id, {**data, "updated_at": _utcnow_iso()})

    def delete_skill(self, skill_id: str, posted_by: str) -> None:
        """Delete a skill document."""
        if self.get_skill(skill_id, posted_by) is not None:
            self._delete("skills", skill_id)

    # ── Reviews ──────────────────────────────────────────────────────────────

    def create_review(self, reviewed_uid: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a review document."""
        doc = {
            "id": str(uuid.uuid4()),
            "reviewed_uid": reviewed_uid,
            "created_at": _utcnow_iso(),
            **data,
        }
        return self._insert("reviews", doc)

    def get_reviews_for_user(self, reviewed_uid: str, limit: int = 50) -> List[Dict[str, Any]]:
        """Get all reviews received by a user."""
        return self._find("reviews", {"reviewed_uid": reviewed_uid}, limit=limit)

    def get_reviews_by_reviewer(self, reviewer_uid: str, limit: int = 50) -> List[Dict[str, Any]]:
        """Get all reviews written by a user."""
        return self._find("reviews", {"reviewer_uid": reviewer_uid}, limit=limit)

    def get_reviews_for_swap(self, swap_request_id: str) -> List[Dict[str, Any]]:
        """Get all reviews for a specific swap request."""
        return self._find("reviews", {"swap_request_id": swap_request_id}, order_by=None)

    def check_review_exists(self, swap_request_id: str, reviewer_uid: str) -> bool:
        """Return True if reviewer already submitted a review for this swap."""
        return self._exists(
            "reviews", {"swap_request_id": swap_request_id, "reviewer_uid": reviewer_uid}
        )

    # ── Notifications ──────────────────────────────────────────────────────

    def create_notification(self, recipient_uid: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a notification."""
        doc = {
            "id": str(uuid.uuid4()),
            "recipient_uid": recipient_uid,
            "is_read": False,
            "created_at": _utcnow_iso(),
            **data,
        }
        return self._insert("notifications", doc)

    def get_notifications(self, recipient_uid: str, limit: int = 50) -> List[Dict[str, Any]]:
        """Get notifications for a user, newest first."""
        return self._find("notifications", {"recipient_uid": recipient_uid}, limit=limit)

    def mark_notification_read(self, notification_id: str, recipient_uid: str) -> None:
        """Mark a single notification as read."""
        self._rowcount(
            "UPDATE notifications SET doc = doc || '{\"is_read\": true}'"
            " WHERE id = %s AND doc @> %s",
            (notification_id, Jsonb({"recipient_uid": recipient_uid})),
        )

    def mark_all_notifications_read(self, recipient_uid: str) -> int:
        """Mark all unread notifications as read. Returns count marked."""
        return self._rowcount(
            "UPDATE notifications SET doc = doc || '{\"is_read\": true}' WHERE doc @> %s",
            (Jsonb({"recipient_uid": recipient_uid, "is_read": False}),),
        )

    def get_unread_notification_count(self, recipient_uid: str) -> int:
        """Get count of unread notifications."""
        rows = self._execute(
            "SELECT count(*) FROM notifications WHERE doc @> %s",
            (Jsonb({"recipient_uid": recipient_uid, "is_read": False}),),
        )
        return rows[0][0]

    def delete_notifications_for_swap(self, request_id: str) -> int:
        """Delete all notifications referencing a swap request. Returns count deleted."""
        return self._delete_matching("notifications", {"related_id": request_id})


# ── Singleton ─────────────────────────────────────────────────────────────────

_db_service: Optional[DatabaseService] = None


def get_db() -> DatabaseService:
    """Return (or lazily create) the singleton DatabaseService."""
    global _db_service
    if _db_service is None:
        _db_service = DatabaseService()
    return _db_service
