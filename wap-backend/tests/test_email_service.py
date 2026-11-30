"""Unit tests for EmailService (Resend HTTP API mocked)."""
from __future__ import annotations

from unittest.mock import MagicMock, patch

import pytest


@pytest.fixture(autouse=True)
def mock_http():
    """Patch the HTTP client so no test talks to the Resend API."""
    with patch("app.email_service.httpx") as http:
        http.post.return_value.json.return_value = {"id": "test-email-id"}
        yield http


def _make_email_service(enabled: bool = True, api_key: str = "re_test_key"):
    """Create an EmailService with Resend settings mocked."""
    import app.email_service as module
    module._email_service = None

    with patch("app.email_service.settings") as mock_settings:
        mock_settings.resend_api_key = api_key if enabled else None
        mock_settings.email_enabled = enabled
        mock_settings.email_from = "noreply@example.com"
        mock_settings.app_url = "https://example.com"

        from app.email_service import EmailService
        return EmailService()


# ── Initialization ─────────────────────────────────────────────────────────────

class TestEmailServiceInit:
    def test_enabled_when_api_key_present(self):
        svc = _make_email_service(enabled=True)
        assert svc.enabled is True

    def test_disabled_when_no_api_key(self):
        svc = _make_email_service(enabled=False)
        assert svc.enabled is False

    def test_from_email_set(self):
        svc = _make_email_service()
        assert svc.from_email == "noreply@example.com"


# ── _send (internal) ─────────────────────────────────────────────────────────

class TestSend:
    def test_sends_when_enabled(self, mock_http):
        svc = _make_email_service()

        result = svc._send("user@example.com", {
            "subject": "Test",
            "html": "<p>Hello</p>",
            "text": "Hello",
        })

        assert result is True
        mock_http.post.assert_called_once()

    def test_returns_false_when_disabled(self, mock_http):
        svc = _make_email_service(enabled=False)
        result = svc._send("user@example.com", {
            "subject": "Test", "html": "<p>Hi</p>", "text": "Hi",
        })
        assert result is False
        mock_http.post.assert_not_called()

    def test_returns_false_on_exception(self, mock_http):
        svc = _make_email_service()
        mock_http.post.side_effect = Exception("Resend API error")

        result = svc._send("user@example.com", {
            "subject": "Test", "html": "<p>Hi</p>", "text": "Hi",
        })
        assert result is False

    def test_sends_to_correct_recipient(self, mock_http):
        svc = _make_email_service()

        svc._send("specific@example.com", {
            "subject": "Sub", "html": "<p>H</p>", "text": "H",
        })

        message = mock_http.post.call_args.kwargs["json"]
        assert message["to"] == ["specific@example.com"]
        assert message["from"] == "noreply@example.com"


# ── send_welcome ──────────────────────────────────────────────────────────────

class TestSendWelcome:
    def test_sends_welcome_email(self, mock_http):
        svc = _make_email_service()

        result = svc.send_welcome(
            to_email="new@example.com",
            user_name="Alice",
            skills_to_offer="Python",
            services_needed="Guitar",
        )
        assert result is True
        mock_http.post.assert_called_once()

    def test_handles_none_user_name(self):
        svc = _make_email_service()

        result = svc.send_welcome(to_email="new@example.com")
        assert result is True


# ── send_swap_request_notification ───────────────────────────────────────────

class TestSendSwapRequestNotification:
    def test_sends_notification(self):
        svc = _make_email_service()

        result = svc.send_swap_request_notification(
            to_email="recipient@example.com",
            recipient_name="Bob",
            requester_name="Alice",
            requester_offers="Python tuition",
            requester_needs="Guitar lessons",
            message="Let's swap!",
            request_id="req123",
        )
        assert result is True

    def test_handles_none_message(self):
        svc = _make_email_service()

        result = svc.send_swap_request_notification(
            to_email="r@example.com",
            recipient_name="Bob",
            requester_name="Alice",
            requester_offers="Python",
            requester_needs="Guitar",
            message=None,
            request_id="req456",
        )
        assert result is True


# ── send_swap_response_notification ──────────────────────────────────────────

class TestSendSwapResponseNotification:
    def test_sends_accepted_notification(self):
        svc = _make_email_service()

        result = svc.send_swap_response_notification(
            to_email="requester@example.com",
            requester_name="Alice",
            recipient_name="Bob",
            accepted=True,
            conversation_id="conv123",
        )
        assert result is True

    def test_sends_declined_notification(self):
        svc = _make_email_service()

        result = svc.send_swap_response_notification(
            to_email="requester@example.com",
            requester_name="Alice",
            recipient_name="Bob",
            accepted=False,
        )
        assert result is True


# ── send_new_message_notification (with debouncing) ───────────────────────────

class TestSendNewMessageNotification:
    def test_sends_on_first_message(self):
        svc = _make_email_service()

        # Mock a disabled (no-op) cache
        mock_cache = MagicMock()
        mock_cache.get.return_value = None  # No debounce key

        with patch("app.email_service.get_cache_service", return_value=mock_cache):
            result = svc.send_new_message_notification(
                to_email="r@example.com",
                recipient_uid="uid_r",
                recipient_name="Bob",
                sender_name="Alice",
                message_preview="Hey there!",
                conversation_id="conv1",
            )

        assert result is True

    def test_debounced_when_recently_sent(self, mock_http):
        svc = _make_email_service()
        mock_cache = MagicMock()
        mock_cache.get.return_value = "1"  # Debounce key exists

        with patch("app.email_service.get_cache_service", return_value=mock_cache):
            result = svc.send_new_message_notification(
                to_email="r@example.com",
                recipient_uid="uid_r",
                recipient_name="Bob",
                sender_name="Alice",
                message_preview="Another message",
                conversation_id="conv1",
            )

        assert result is False
        mock_http.post.assert_not_called()

    def test_sets_debounce_key_after_successful_send(self):
        svc = _make_email_service()
        mock_cache = MagicMock()
        mock_cache.get.return_value = None

        with patch("app.email_service.get_cache_service", return_value=mock_cache):
            svc.send_new_message_notification(
                to_email="r@example.com",
                recipient_uid="uid_r",
                recipient_name="Bob",
                sender_name="Alice",
                message_preview="Hi",
                conversation_id="conv2",
            )

        # Should have set the debounce key with 15-minute TTL
        mock_cache.set.assert_called_once()
        call_kwargs = mock_cache.set.call_args
        assert call_kwargs[1].get("ttl") == 900


# ── Singleton ─────────────────────────────────────────────────────────────────

class TestGetEmailService:
    def test_returns_same_instance(self):
        import app.email_service as module
        original = module._email_service
        module._email_service = None
        try:
            with patch("app.email_service.settings") as s:
                s.resend_api_key = None
                s.email_enabled = False
                s.email_from = "x@x.com"
                svc1 = module.get_email_service()
                svc2 = module.get_email_service()
                assert svc1 is svc2
        finally:
            module._email_service = original
