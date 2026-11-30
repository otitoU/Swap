"""Integration tests for DatabaseService and vector search against a real Postgres.

Set TEST_DATABASE_URL to a disposable Postgres with pgvector and the schema from
supabase/migrations applied, e.g.:

    docker run -d --name swap-pg -e POSTGRES_PASSWORD=postgres -p 54329:5432 pgvector/pgvector:pg16
    psql postgresql://postgres:postgres@localhost:54329/postgres -f ../supabase/migrations/0001_init.sql
    TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:54329/postgres pytest tests/test_database.py

Every table is truncated between tests. Skipped when TEST_DATABASE_URL is unset.
"""
from __future__ import annotations

import os

import pytest

TEST_DATABASE_URL = os.getenv("TEST_DATABASE_URL")
pytestmark = pytest.mark.skipif(not TEST_DATABASE_URL, reason="TEST_DATABASE_URL not set")


@pytest.fixture(scope="module")
def db():
    from app.database import DatabaseService
    return DatabaseService(TEST_DATABASE_URL)


@pytest.fixture(autouse=True)
def _truncate(db):
    tables = ", ".join(db.TABLES + ("profile_vectors", "skill_vectors"))
    db._execute(f"TRUNCATE {tables}")


# ── Profiles ──────────────────────────────────────────────────────────────────

class TestProfiles:
    def test_create_and_get(self, db):
        db.create_profile("u1", {"email": "u1@example.com", "bio": "hi"})
        p = db.get_profile("u1")
        assert p["uid"] == "u1" and p["bio"] == "hi" and p["created_at"]

    def test_get_missing_returns_none(self, db):
        assert db.get_profile("nope") is None

    def test_update_merges(self, db):
        db.create_profile("u1", {"email": "a@x.com", "bio": "old", "city": "LR"})
        p = db.update_profile("u1", {"bio": "new"})
        assert p["bio"] == "new" and p["city"] == "LR"
        assert db.get_profile("u1")["bio"] == "new"

    def test_update_missing_raises(self, db):
        with pytest.raises(KeyError):
            db.update_profile("nope", {"bio": "x"})

    def test_upsert_keeps_created_at(self, db):
        first = db.upsert_profile("u1", {"email": "a@x.com"})
        second = db.upsert_profile("u1", {"email": "b@x.com"})
        assert second["created_at"] == first["created_at"]
        assert db.get_profile("u1")["email"] == "b@x.com"

    def test_get_by_email_and_list(self, db):
        db.create_profile("u1", {"email": "a@x.com"})
        db.create_profile("u2", {"email": "b@x.com"})
        assert db.get_profile_by_email("b@x.com")["uid"] == "u2"
        assert db.get_profile_by_email("c@x.com") is None
        assert len(db.list_profiles()) == 2

    def test_delete(self, db):
        db.create_profile("u1", {"email": "a@x.com"})
        db.delete_profile("u1")
        assert db.get_profile("u1") is None


# ── Conversations & messages ──────────────────────────────────────────────────

class TestMessaging:
    def test_conversations_for_user(self, db):
        c = db.create_conversation({"participant_uids": ["a", "b"]})
        db.create_conversation({"participant_uids": ["b", "c"]})
        assert [x["id"] for x in db.query_conversations_for_user("a")] == [c["id"]]
        assert len(db.query_conversations_for_user("b")) == 2

    def test_update_conversation(self, db):
        c = db.create_conversation({"participant_uids": ["a", "b"], "last_message": ""})
        updated = db.update_conversation(c["id"], {"last_message": "hey"})
        assert updated["last_message"] == "hey" and updated["participant_uids"] == ["a", "b"]
        with pytest.raises(KeyError):
            db.update_conversation("nope", {})

    def test_messages_newest_first_with_cursor(self, db):
        for i in range(5):
            db.create_message("c1", {"text": f"m{i}", "sent_at": f"2026-01-01T00:00:0{i}+00:00"})
        msgs = db.get_messages("c1", limit=2)
        assert [m["text"] for m in msgs] == ["m4", "m3"]
        older = db.get_messages("c1", limit=10, before=msgs[-1]["sent_at"])
        assert [m["text"] for m in older] == ["m2", "m1", "m0"]

    def test_update_and_delete_messages(self, db):
        m = db.create_message("c1", {"text": "hi", "read": False})
        db.update_message("c1", m["id"], {"read": True})
        assert db.get_all_messages_in_conversation("c1")[0]["read"] is True
        assert db.delete_messages_for_conversation("c1") == 1


# ── Swap requests ─────────────────────────────────────────────────────────────

class TestSwapRequests:
    def test_incoming_outgoing_and_pending(self, db):
        r = db.create_swap_request("a", {"requester_uid": "a", "recipient_uid": "b", "status": "pending"})
        assert db.get_swap_request_by_id(r["id"])["uid"] == "a"
        assert len(db.query_outgoing_requests("a")) == 1
        assert len(db.query_incoming_requests("b", status="pending")) == 1
        assert db.query_incoming_requests("b", status="accepted") == []
        assert db.check_pending_request_exists("a", "b")
        assert not db.check_pending_request_exists("b", "a")

    def test_update_and_delete(self, db):
        r = db.create_swap_request("a", {"requester_uid": "a", "recipient_uid": "b", "status": "pending"})
        assert db.update_swap_request(r["id"], "a", {"status": "accepted"})["status"] == "accepted"
        db.delete_swap_request(r["id"], "a")
        assert db.get_swap_request_by_id(r["id"]) is None


# ── Moderation ────────────────────────────────────────────────────────────────

class TestModeration:
    def test_blocks(self, db):
        b = db.create_block("a", {"blocker_uid": "a", "blocked_uid": "b"})
        assert db.check_blocked("a", "b") and db.check_blocked("b", "a")
        assert len(db.list_blocks_by_user("a")) == 1
        db.delete_block(b["id"], "a")
        assert not db.check_blocked("a", "b")

    def test_reports(self, db):
        db.create_report("a", {"reporter_uid": "a", "reported_uid": "b"})
        assert len(db.list_user_reports("a")) == 1


# ── Points, skills, reviews, notifications ────────────────────────────────────

class TestOtherCollections:
    def test_points_balance(self, db):
        db.create_points_transaction("a", {"type": "earned", "points": 10, "credits": 5})
        db.create_points_transaction("a", {"type": "spent", "points": 3, "credits": 1})
        assert db.get_points_balance("a") == {"points": 7, "credits": 4}
        assert len(db.get_points_history("a")) == 2

    def test_skills_scoped_to_poster(self, db):
        s = db.create_skill("a", {"title": "Web design"})
        assert db.get_skill(s["id"], "a")["title"] == "Web design"
        assert db.get_skill(s["id"], "b") is None
        assert db.update_skill(s["id"], "b", {"title": "x"}) is None
        assert db.update_skill(s["id"], "a", {"title": "Web dev"})["title"] == "Web dev"
        db.delete_skill(s["id"], "b")
        assert db.get_skills_by_user("a")
        db.delete_skill(s["id"], "a")
        assert db.get_skills_by_user("a") == []

    def test_reviews(self, db):
        db.create_review("b", {"reviewer_uid": "a", "swap_request_id": "s1", "rating": 5})
        assert len(db.get_reviews_for_user("b")) == 1
        assert len(db.get_reviews_by_reviewer("a")) == 1
        assert len(db.get_reviews_for_swap("s1")) == 1
        assert db.check_review_exists("s1", "a") and not db.check_review_exists("s1", "b")

    def test_notifications(self, db):
        n = db.create_notification("a", {"related_id": "s1"})
        db.create_notification("a", {"related_id": "s2"})
        db.create_notification("b", {"related_id": "s1"})
        assert db.get_unread_notification_count("a") == 2
        db.mark_notification_read(n["id"], "b")  # wrong owner: no change
        assert db.get_unread_notification_count("a") == 2
        db.mark_notification_read(n["id"], "a")
        assert db.get_unread_notification_count("a") == 1
        assert db.mark_all_notifications_read("a") == 1
        assert db.get_unread_notification_count("a") == 0
        assert db.delete_notifications_for_swap("s1") == 2


# ── Vector search ─────────────────────────────────────────────────────────────

def _unit(i: int, dim: int = 384) -> list:
    v = [0.0] * dim
    v[i] = 1.0
    return v


class TestVectorSearch:
    def test_profile_offer_and_need_search(self, db):
        from app.vector_search import ProfileSearchService
        svc = ProfileSearchService(db)
        svc.upsert_profile("u1", _unit(0), _unit(1), {"uid": "u1", "display_name": "Ada"})
        svc.upsert_profile("u2", _unit(2), _unit(3), {"uid": "u2", "display_name": "Bo"})

        offers = svc.search_offers(_unit(0), limit=5, score_threshold=0.6)
        assert [m["uid"] for m in offers] == ["u1"]
        assert offers[0]["score"] == pytest.approx(1.0)
        # Orthogonal (unrelated) vectors score 0.5 on the Azure-compatible scale
        assert {m["uid"]: m["score"] for m in svc.search_offers(_unit(0), score_threshold=0)}["u2"] == pytest.approx(0.5)
        assert [m["uid"] for m in svc.search_needs(_unit(3), score_threshold=0.6)] == ["u2"]

        svc.update_profile_field("u1", "photo_url", "http://img")
        assert svc.search_offers(_unit(0), score_threshold=0.6)[0]["photo_url"] == "http://img"
        svc.delete_profile("u1")
        assert svc.search_offers(_unit(0), score_threshold=0.6) == []

    def test_zero_vector_stored_as_null(self, db):
        from app.vector_search import ProfileSearchService
        svc = ProfileSearchService(db)
        svc.upsert_profile("u1", _unit(0), [0.0] * 384, {"uid": "u1"})
        assert svc.search_needs(_unit(0), score_threshold=0) == []
        assert len(svc.search_offers(_unit(0), score_threshold=0)) == 1

    def test_skill_search_filters_and_dedups(self, db):
        from app.vector_search import SkillsSearchService
        svc = SkillsSearchService(db)
        svc.upsert_skill("s1", _unit(0), {"posted_by": "a", "title": "Logo", "category": "Design", "poster_name": "Ada"})
        svc.upsert_skill("s2", _unit(0), {"posted_by": "a", "title": "Logo", "category": "Design", "poster_name": "Ada"})
        svc.upsert_skill("s3", _unit(0), {"posted_by": "b", "title": "Taxes", "category": "Finance", "poster_name": "Bo"})

        all_hits = svc.search_skills(_unit(0), score_threshold=0.6)
        assert sorted(h["title"] for h in all_hits) == ["Logo", "Taxes"]
        design = svc.search_skills(_unit(0), category_filter="design", score_threshold=0.6)
        assert [h["title"] for h in design] == ["Logo"]

        svc.update_poster_fields("a", {"poster_photo_url": "http://p"})
        assert design and svc.search_skills(_unit(0), category_filter="Design", score_threshold=0.6)[0]["poster_photo_url"] == "http://p"

        assert len(svc.list_all()) == 3
        svc.delete_skills(["s1", "s2"])
        svc.delete_skill("s3")
        assert svc.list_all() == []
