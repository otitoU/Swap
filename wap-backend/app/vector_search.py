"""pgvector-backed search for profile matching and skill discovery."""

import logging
from typing import Any, Dict, List, Optional

from psycopg.types.json import Jsonb

from app.database import get_db

logger = logging.getLogger(__name__)


def _vec(values: List[float]) -> Optional[str]:
    """Format a vector as a pgvector literal. All-zero vectors (empty text) become NULL."""
    if not any(values):
        return None
    return "[" + ",".join(str(float(v)) for v in values) + "]"


# Score = 1 / (1 + cosine distance), the same scale Azure AI Search used, so the
# thresholds callers pass (0.2 – 0.65) keep their meaning: 1.0 is identical,
# 0.5 is unrelated (cosine 0).
def _score(column: str) -> str:
    return f"1 / (1 + ({column} <=> %s::vector))"


def _profile_match(doc_id: str, payload: Dict[str, Any], score: float) -> Dict[str, Any]:
    return {
        "username": doc_id,
        "score": score,
        "uid": payload.get("uid", doc_id),
        "email": payload.get("email"),
        "display_name": payload.get("display_name"),
        "photo_url": payload.get("photo_url"),
        "full_name": payload.get("full_name"),
        "bio": payload.get("bio"),
        "city": payload.get("city"),
        "timezone": payload.get("timezone"),
        "skills_to_offer": payload.get("skills_to_offer"),
        "services_needed": payload.get("services_needed"),
        "dm_open": payload.get("dm_open"),
        "show_city": payload.get("show_city"),
        "account_type": payload.get("account_type") or "person",
        "swap_credits": payload.get("swap_credits") or 0,
        "swaps_completed": payload.get("swaps_completed") or 0,
        "average_rating": float(payload.get("average_rating") or 0),
        "review_count": int(payload.get("review_count") or 0),
    }


class ProfileSearchService:
    """Vector search over profile offers and needs."""

    def __init__(self, db=None):
        self.db = db or get_db()

    def upsert_profile(
        self,
        username: str,
        offer_vec: List[float],
        need_vec: List[float],
        payload: Dict[str, Any],
    ):
        """Store a profile's vectors and the fields shown in search results."""
        self.db._execute(
            "INSERT INTO profile_vectors (id, payload, offer_vec, need_vec)"
            " VALUES (%s, %s, %s::vector, %s::vector)"
            " ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload,"
            " offer_vec = EXCLUDED.offer_vec, need_vec = EXCLUDED.need_vec",
            (username, Jsonb(payload), _vec(offer_vec), _vec(need_vec)),
        )

    def update_profile_field(self, uid: str, field: str, value: Any):
        """Update one denormalized field on a profile's search entry."""
        self.db._execute(
            "UPDATE profile_vectors SET payload = payload || %s WHERE id = %s",
            (Jsonb({field: value}), uid),
        )

    def _search(self, column: str, query_vec: List[float], limit: int, score_threshold: float):
        rows = self.db._execute(
            f"SELECT id, payload, {_score(column)} AS score FROM profile_vectors"
            f" WHERE {column} IS NOT NULL ORDER BY {column} <=> %s::vector LIMIT %s",
            (_vec(query_vec), _vec(query_vec), limit),
        )
        return [
            _profile_match(doc_id, payload, float(score))
            for doc_id, payload, score in rows
            if score >= score_threshold
        ]

    def search_offers(
        self,
        query_vec: List[float],
        limit: int = 10,
        score_threshold: float = 0.3,
    ) -> List[Dict[str, Any]]:
        """Find profiles whose offers are closest to query_vec."""
        return self._search("offer_vec", query_vec, limit, score_threshold)

    def search_needs(
        self,
        query_vec: List[float],
        limit: int = 10,
        score_threshold: float = 0.3,
    ) -> List[Dict[str, Any]]:
        """Find profiles whose needs are closest to query_vec."""
        return self._search("need_vec", query_vec, limit, score_threshold)

    def delete_profile(self, username: str):
        """Remove a profile from search."""
        self.db._execute("DELETE FROM profile_vectors WHERE id = %s", (username,))


class SkillsSearchService:
    """Vector search over posted skills."""

    def __init__(self, db=None):
        self.db = db or get_db()

    def upsert_skill(self, skill_id: str, skill_vec: List[float], payload: Dict[str, Any]):
        """Store a skill's vector and the fields shown in search results."""
        tags = payload.get("tags", [])
        payload = {**payload, "tags": tags if isinstance(tags, list) else []}
        self.db._execute(
            "INSERT INTO skill_vectors (id, posted_by, category, payload, skill_vec)"
            " VALUES (%s, %s, %s, %s, %s::vector)"
            " ON CONFLICT (id) DO UPDATE SET posted_by = EXCLUDED.posted_by,"
            " category = EXCLUDED.category, payload = EXCLUDED.payload,"
            " skill_vec = EXCLUDED.skill_vec",
            (
                skill_id,
                payload.get("posted_by", ""),
                payload.get("category", ""),
                Jsonb(payload),
                _vec(skill_vec),
            ),
        )

    def update_poster_fields(self, posted_by: str, fields: dict):
        """Update denormalized poster fields on all skills by a given user."""
        self.db._execute(
            "UPDATE skill_vectors SET payload = payload || %s WHERE posted_by = %s",
            (Jsonb(fields), posted_by),
        )

    def search_skills(
        self,
        query_vec: List[float],
        limit: int = 10,
        category_filter: Optional[str] = None,
        score_threshold: float = 0.3,
    ) -> List[Dict[str, Any]]:
        """Search skills by vector similarity with optional category filter."""
        where = "skill_vec IS NOT NULL"
        params: List[Any] = [_vec(query_vec)]
        if category_filter:
            where += " AND lower(category) = lower(%s)"
            params.append(category_filter)
        params += [_vec(query_vec), limit]

        rows = self.db._execute(
            f"SELECT id, payload, {_score('skill_vec')} AS score FROM skill_vectors"
            f" WHERE {where} ORDER BY skill_vec <=> %s::vector LIMIT %s",
            params,
        )

        matches = []
        for doc_id, p, score in rows:
            if score < score_threshold:
                continue
            matches.append({
                "id": doc_id,
                "skill_id": doc_id,
                "posted_by": p.get("posted_by"),
                "title": p.get("title"),
                "description": p.get("description"),
                "category": p.get("category"),
                "difficulty": p.get("difficulty"),
                "estimated_hours": p.get("estimated_hours") or 1,
                "delivery": p.get("delivery") or "Remote Only",
                "tags": p.get("tags") or [],
                "deliverables": [],
                "poster_name": p.get("poster_name") or "",
                "poster_city": p.get("poster_city") or "",
                "poster_swap_credits": int(p.get("poster_swap_credits") or 0),
                "poster_average_rating": float(p.get("poster_average_rating") or 0),
                "poster_review_count": int(p.get("poster_review_count") or 0),
                "poster_account_type": p.get("poster_account_type") or "person",
                "poster_photo_url": p.get("poster_photo_url") or "",
                "swap_for": p.get("swap_for") or "",
                "score": float(score),
            })

        # Seed data can hold the same skill twice under different ids; keep the best hit.
        best: Dict[str, Dict[str, Any]] = {}
        for m in matches:
            key = f"{m['poster_name']}::{m['title']}"
            if key not in best or m["score"] > best[key]["score"]:
                best[key] = m
        return list(best.values())

    def list_all(self) -> List[Dict[str, Any]]:
        """Return id, poster and title for every indexed skill."""
        rows = self.db._execute("SELECT id, posted_by, payload FROM skill_vectors ORDER BY id")
        return [
            {
                "id": doc_id,
                "posted_by": posted_by,
                "title": p.get("title", ""),
                "poster_name": p.get("poster_name", ""),
            }
            for doc_id, posted_by, p in rows
        ]

    def delete_skills(self, skill_ids: List[str]):
        """Remove several skills from search."""
        if skill_ids:
            self.db._execute("DELETE FROM skill_vectors WHERE id = ANY(%s)", (skill_ids,))

    def delete_skill(self, skill_id: str):
        """Remove a skill from search."""
        self.delete_skills([skill_id])


# Global instances
_profile_search_service = None
_skills_search_service = None


def get_profile_search_service() -> ProfileSearchService:
    """Get or create the profile search singleton."""
    global _profile_search_service
    if _profile_search_service is None:
        _profile_search_service = ProfileSearchService()
    return _profile_search_service


def get_skills_search_service() -> SkillsSearchService:
    """Get or create the skills search singleton."""
    global _skills_search_service
    if _skills_search_service is None:
        _skills_search_service = SkillsSearchService()
    return _skills_search_service
