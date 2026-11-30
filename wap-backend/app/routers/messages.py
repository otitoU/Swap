"""Messaging endpoints for conversations and messages."""

from typing import Optional, List
from datetime import datetime
from fastapi import APIRouter, HTTPException, Query, UploadFile, File

from app.schemas import (
    MessageCreate,
    MessageResponse,
    ConversationResponse,
    ConversationListResponse,
    ConversationStatus,
    LastMessage,
    OtherParticipant,
    SwapRequestStatus,
    MessageType,
)
from app.database import get_db
from app.email_service import get_email_service
from app.storage_service import get_storage_service
from app.cache import get_cache_service

_MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024  # 10 MB

router = APIRouter(prefix="/conversations", tags=["messaging"])


def _convert_timestamp(value) -> Optional[str]:
    """Convert a timestamp to ISO string."""
    if value is None:
        return None
    if hasattr(value, "isoformat"):
        return value.isoformat()
    return str(value)


def _get_other_participant(participant_uids: List[str], current_uid: str) -> Optional[OtherParticipant]:
    """Get the other participant's profile info."""
    other_uid = next((uid for uid in participant_uids if uid != current_uid), None)
    if not other_uid:
        return None
    db = get_db()
    profile = db.get_profile(other_uid)
    if not profile:
        return None
    return OtherParticipant(
        uid=other_uid,
        display_name=profile.get("display_name"),
        photo_url=profile.get("photo_url"),
        skills_to_offer=profile.get("skills_to_offer"),
    )


def _build_conversation_response(data: dict, uid: str) -> ConversationResponse:
    """Build a ConversationResponse from a database document."""
    unread_counts = data.get("unread_counts", {})
    unread_count = unread_counts.get(uid, 0)

    last_message = None
    if data.get("last_message"):
        lm = data["last_message"]
        last_message = LastMessage(
            content=lm.get("content", ""),
            sender_uid=lm.get("sender_uid", ""),
            sent_at=_convert_timestamp(lm.get("sent_at")) or datetime.utcnow().isoformat(),
        )

    other_participant = _get_other_participant(data.get("participant_uids", []), uid)

    return ConversationResponse(
        id=data["id"],
        participant_uids=data.get("participant_uids", []),
        swap_request_id=data.get("swap_request_id", ""),
        created_at=_convert_timestamp(data.get("created_at")) or datetime.utcnow().isoformat(),
        updated_at=_convert_timestamp(data.get("updated_at")) or datetime.utcnow().isoformat(),
        last_message=last_message,
        unread_count=unread_count,
        status=ConversationStatus(data.get("status", "active")),
        other_participant=other_participant,
    )


@router.get("", response_model=ConversationListResponse)
def list_conversations(
    uid: str = Query(..., description="UID of the user"),
    limit: int = Query(20, ge=1, le=50, description="Max conversations to return"),
    offset: int = Query(0, ge=0, description="Offset for pagination"),
):
    """
    List all conversations for a user.

    - Returns conversations sorted by updated_at (most recent first)
    - Includes last message preview and unread count
    - Enriches with other participant's profile info
    - Excludes blocked conversations
    """
    db = get_db()
    all_docs = db.query_conversations_for_user(uid)

    # Filter to active conversations only
    active = [d for d in all_docs if d.get("status") == ConversationStatus.active.value]

    # Sort by updated_at descending
    active.sort(key=lambda d: d.get("updated_at", ""), reverse=True)

    total = len(active)
    paginated = active[offset: offset + limit]
    has_more = (offset + limit) < total

    conversations = [_build_conversation_response(d, uid) for d in paginated]

    return ConversationListResponse(conversations=conversations, total=total, has_more=has_more)


@router.get("/unread-count")
def get_total_unread(uid: str = Query(..., description="UID of the user")):
    """Get total unread message count across all conversations."""
    db = get_db()
    all_docs = db.query_conversations_for_user(uid)

    total_unread = sum(
        d.get("unread_counts", {}).get(uid, 0)
        for d in all_docs
        if d.get("status") == ConversationStatus.active.value
    )
    return {"total_unread": total_unread}


@router.get("/{conversation_id}", response_model=ConversationResponse)
def get_conversation(
    conversation_id: str,
    uid: str = Query(..., description="UID of the requesting user"),
):
    """Get a single conversation by ID."""
    db = get_db()

    data = db.get_conversation(conversation_id)
    if not data:
        raise HTTPException(status_code=404, detail="Conversation not found")

    if uid not in data.get("participant_uids", []):
        raise HTTPException(status_code=403, detail="Not authorized to view this conversation")

    return _build_conversation_response(data, uid)


@router.get("/{conversation_id}/messages", response_model=List[MessageResponse])
def get_messages(
    conversation_id: str,
    uid: str = Query(..., description="UID of the requesting user"),
    limit: int = Query(50, ge=1, le=100, description="Max messages to return"),
    before: Optional[str] = Query(None, description="Cursor: get messages before this timestamp (ISO format)"),
):
    """
    Get messages in a conversation with cursor pagination.

    - Returns messages sorted by sent_at descending (newest first)
    - Use 'before' parameter for pagination (pass the oldest message's sent_at)
    """
    db = get_db()

    conv = db.get_conversation(conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    if uid not in conv.get("participant_uids", []):
        raise HTTPException(status_code=403, detail="Not authorized to view this conversation")

    messages = db.get_messages(conversation_id, limit=limit, before=before)

    # Auto-mark messages from other senders as delivered when this user fetches them
    now = datetime.utcnow().isoformat()
    for m in messages:
        if m.get("sender_uid") != uid and not m.get("delivered_at"):
            db.update_message(
                conversation_id=conversation_id,
                message_id=m["id"],
                data={"delivered_at": now},
            )
            m["delivered_at"] = now

    return [
        MessageResponse(
            id=m["id"],
            conversation_id=conversation_id,
            sender_uid=m.get("sender_uid", ""),
            content=m.get("content", ""),
            sent_at=_convert_timestamp(m.get("sent_at")) or datetime.utcnow().isoformat(),
            delivered_at=_convert_timestamp(m.get("delivered_at")),
            read_at=_convert_timestamp(m.get("read_at")),
            read_by=m.get("read_by", []),
            type=MessageType(m.get("type", "text")),
            attachment_url=m.get("attachment_url"),
            attachment_filename=m.get("attachment_filename"),
        )
        for m in messages
    ]


@router.post("/{conversation_id}/attachments")
async def upload_attachment(
    conversation_id: str,
    uid: str = Query(..., description="UID of the sender"),
    file: UploadFile = File(...),
):
    """
    Upload a file attachment for a conversation message.

    - Validates user is a participant
    - Validates file size (<=10MB)
    - Returns the blob URL to include in a subsequent message
    """
    db = get_db()

    conv = db.get_conversation(conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    if uid not in conv.get("participant_uids", []):
        raise HTTPException(status_code=403, detail="Not a participant in this conversation")

    file_bytes = await file.read()
    if len(file_bytes) > _MAX_ATTACHMENT_SIZE:
        raise HTTPException(status_code=400, detail="File too large. Maximum size is 10 MB.")

    storage_service = get_storage_service()
    url = storage_service.upload_chat_attachment(
        conversation_id=conversation_id,
        sender_uid=uid,
        file_bytes=file_bytes,
        content_type=file.content_type,
    )
    return {"attachment_url": url}


@router.post("/{conversation_id}/messages", response_model=MessageResponse)
def send_message(
    conversation_id: str,
    message: MessageCreate,
    uid: str = Query(..., description="UID of the sender"),
):
    """
    Send a message in a conversation.

    - Validates user is a participant
    - Validates conversation is active
    - Validates associated swap request is accepted
    - Updates conversation's last_message and unread_counts
    - Sends email notification to recipient
    """
    db = get_db()
    email_service = get_email_service()

    conv = db.get_conversation(conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    if uid not in conv.get("participant_uids", []):
        raise HTTPException(status_code=403, detail="Not a participant in this conversation")

    if conv.get("status") == ConversationStatus.blocked.value:
        raise HTTPException(status_code=403, detail="This conversation has been blocked")

    if not message.has_content:
        raise HTTPException(status_code=400, detail="Message must have content or an attachment")

    # Validate swap request is still accepted
    swap_request_id = conv.get("swap_request_id")
    if swap_request_id:
        swap = db.get_swap_request_by_id(swap_request_id)
        if swap and swap.get("status") != SwapRequestStatus.accepted.value:
            raise HTTPException(status_code=403, detail="Swap request is no longer accepted")

    now = datetime.utcnow().isoformat()

    msg_data = {
        "sender_uid": uid,
        "content": message.content,
        "sent_at": now,
        "delivered_at": None,
        "read_at": None,
        "read_by": [uid],
        "type": MessageType.text.value,
    }
    if message.attachment_url:
        msg_data["attachment_url"] = message.attachment_url
    if message.attachment_filename:
        msg_data["attachment_filename"] = message.attachment_filename

    msg = db.create_message(
        conversation_id=conversation_id,
        data=msg_data,
    )

    # Determine last_message preview text
    has_text = bool(message.content.strip())
    if has_text:
        preview_text = message.content[:100]
    elif message.attachment_filename:
        ext = message.attachment_filename.rsplit(".", 1)[-1].lower() if "." in message.attachment_filename else ""
        if ext in {"jpg", "jpeg", "png", "gif", "webp"}:
            preview_text = "\U0001f4f7 Photo"
        else:
            preview_text = "\U0001f4ce " + message.attachment_filename
    else:
        preview_text = "\U0001f4ce Attachment"

    # Update conversation unread counts + last_message
    participant_uids = conv.get("participant_uids", [])
    other_uid = next((u for u in participant_uids if u != uid), None)

    unread_counts = dict(conv.get("unread_counts", {}))
    if other_uid:
        unread_counts[other_uid] = unread_counts.get(other_uid, 0) + 1

    db.update_conversation(
        conversation_id=conversation_id,
        update_data={
            "last_message": {
                "content": preview_text,
                "sender_uid": uid,
                "sent_at": now,
            },
            "unread_counts": unread_counts,
        },
    )

    # Notification body
    notification_body_suffix = "sent you a message"
    email_preview = message.content[:100]
    if not has_text and message.attachment_url:
        notification_body_suffix = "sent you a file"
        email_preview = preview_text

    # Email notification to other participant
    if other_uid:
        other_profile = db.get_profile(other_uid)
        sender_profile = db.get_profile(uid)
        if other_profile and other_profile.get("email_updates", True) and other_profile.get("email"):
            email_service.send_new_message_notification(
                to_email=other_profile["email"],
                recipient_uid=other_uid,
                recipient_name=other_profile.get("display_name", "there"),
                sender_name=sender_profile.get("display_name", "Someone") if sender_profile else "Someone",
                message_preview=email_preview,
                conversation_id=conversation_id,
            )

    # Create notification for recipient
    if other_uid:
        try:
            sender_profile_data = db.get_profile(uid)
            sender_name = sender_profile_data.get("display_name", "Someone") if sender_profile_data else "Someone"
            db.create_notification(
                recipient_uid=other_uid,
                data={
                    "type": "new_message",
                    "title": "New Message",
                    "body": f"{sender_name} {notification_body_suffix}",
                    "sender_uid": uid,
                    "sender_name": sender_name,
                    "related_id": conversation_id,
                },
            )
        except Exception:
            pass

    return MessageResponse(
        id=msg["id"],
        conversation_id=conversation_id,
        sender_uid=uid,
        content=message.content,
        sent_at=now,
        delivered_at=None,
        read_at=None,
        read_by=[uid],
        type=MessageType.text,
        attachment_url=message.attachment_url,
        attachment_filename=message.attachment_filename,
    )


@router.post("/{conversation_id}/mark-read")
def mark_conversation_read(
    conversation_id: str,
    uid: str = Query(..., description="UID of the user"),
):
    """
    Mark all messages in a conversation as read by this user.

    - Updates all unread messages with read_at and read_by
    - Resets unread_count for this user to 0
    """
    db = get_db()

    conv = db.get_conversation(conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    if uid not in conv.get("participant_uids", []):
        raise HTTPException(status_code=403, detail="Not authorized")

    now = datetime.utcnow().isoformat()

    all_messages = db.get_all_messages_in_conversation(conversation_id)
    for msg in all_messages:
        read_by = msg.get("read_by", [])
        if uid not in read_by and msg.get("sender_uid") != uid:
            db.update_message(
                conversation_id=conversation_id,
                message_id=msg["id"],
                data={"read_by": read_by + [uid], "read_at": now},
            )

    unread_counts = dict(conv.get("unread_counts", {}))
    unread_counts[uid] = 0
    db.update_conversation(conversation_id, {"unread_counts": unread_counts})

    return {"message": "Marked as read", "conversation_id": conversation_id}
