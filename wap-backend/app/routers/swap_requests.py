"""Swap request management endpoints."""

from typing import Optional, List
from datetime import datetime
from fastapi import APIRouter, HTTPException, Query

from app.schemas import (
    SwapRequestCreate,
    SwapRequestResponse,
    SwapRequestAction,
    SwapRequestStatus,
    SwapParticipant,
    SwapConfirmRequest,
    ConversationStatus,
    SwapType,
    PointsTransactionReason,
)
from app.database import get_db
from app.email_service import get_email_service
from app.routers.points import award_swap_points

# Constants for indirect swap pricing
POINTS_PER_HOUR_INDIRECT = 10  # Points cost per hour for indirect swaps

router = APIRouter(prefix="/swap-requests", tags=["swap-requests"])


def _get_participant_profile(uid: str) -> Optional[SwapParticipant]:
    """Get minimal profile info for a swap participant."""
    db = get_db()
    profile = db.get_profile(uid)
    if not profile:
        return None
    return SwapParticipant(
        uid=profile.get("uid", uid),
        display_name=profile.get("display_name"),
        photo_url=profile.get("photo_url"),
        email=profile.get("email"),
        skills_to_offer=profile.get("skills_to_offer"),
        services_needed=profile.get("services_needed"),
    )


def _convert_timestamps(data: dict) -> dict:
    """Ensure timestamp fields are ISO strings."""
    for field in ["created_at", "updated_at", "responded_at"]:
        if field in data and data[field]:
            if hasattr(data[field], "isoformat"):
                data[field] = data[field].isoformat()
            elif not isinstance(data[field], str):
                data[field] = str(data[field])
    return data


def _enrich_swap_request(request_data: dict) -> SwapRequestResponse:
    """Enrich swap request with participant profiles and formatted completion data."""
    request_data = _convert_timestamps(request_data)
    requester_profile = _get_participant_profile(request_data["requester_uid"])
    recipient_profile = _get_participant_profile(request_data["recipient_uid"])
    return SwapRequestResponse(
        **request_data,
        requester_profile=requester_profile,
        recipient_profile=recipient_profile,
    )


def _reserve_points(db, uid: str, amount: int, swap_id: str) -> bool:
    """Reserve points for an indirect swap. Returns True if successful."""
    profile = db.get_profile(uid)
    if not profile:
        return False

    current_balance = profile.get("swap_points", 0)
    if current_balance < amount:
        return False

    new_balance = current_balance - amount
    now = datetime.utcnow().isoformat()

    # Create reservation transaction
    db.create_points_transaction(
        uid=uid,
        data={
            "uid": uid,
            "type": "spent",
            "points": amount,
            "reason": PointsTransactionReason.indirect_swap_reserved.value,
            "description": f"Points reserved for indirect swap",
            "swap_request_id": swap_id,
        },
    )

    # Update profile balance
    db.update_profile(uid, {"swap_points": new_balance})
    return True


def _refund_reserved_points(db, uid: str, amount: int, swap_id: str):
    """Refund reserved points when a swap is declined or cancelled."""
    profile = db.get_profile(uid)
    if not profile:
        return

    current_balance = profile.get("swap_points", 0)
    new_balance = current_balance + amount

    # Create refund transaction
    db.create_points_transaction(
        uid=uid,
        data={
            "uid": uid,
            "type": "earned",
            "points": amount,
            "reason": PointsTransactionReason.indirect_swap_refund.value,
            "description": f"Points refunded for declined/cancelled swap",
            "swap_request_id": swap_id,
        },
    )

    # Update profile balance
    db.update_profile(uid, {"swap_points": new_balance})


@router.post("", response_model=SwapRequestResponse)
def create_swap_request(
    request: SwapRequestCreate,
    requester_uid: str = Query(..., description="UID of the requester"),
):
    """
    Create a new swap request.

    - Creates a pending swap request in the database
    - Sends email notification to recipient if email_updates enabled
    - Returns the created request with participant profiles
    """
    db = get_db()
    email_service = get_email_service()

    if requester_uid == request.recipient_uid:
        raise HTTPException(status_code=400, detail="Cannot send swap request to yourself")

    if db.check_blocked(requester_uid, request.recipient_uid):
        raise HTTPException(status_code=403, detail="Cannot send request to this user")

    recipient_profile = db.get_profile(request.recipient_uid)
    if not recipient_profile:
        raise HTTPException(status_code=404, detail="Recipient not found")

    if db.check_pending_request_exists(requester_uid, request.recipient_uid):
        raise HTTPException(status_code=400, detail="You already have a pending request to this user")

    is_indirect = request.swap_type == SwapType.indirect
    points_reserved = 0

    if is_indirect:
        if not request.points_offered or request.points_offered <= 0:
            raise HTTPException(status_code=400, detail="Points offered must be > 0 for indirect swaps")
        points_reserved = request.points_offered
    else:
        if not request.requester_offer:
            raise HTTPException(status_code=400, detail="requester_offer is required for direct swaps")

    now = datetime.utcnow().isoformat()
    request_doc = db.create_swap_request(
        requester_uid=requester_uid,
        data={
            "requester_uid": requester_uid,
            "recipient_uid": request.recipient_uid,
            "status": SwapRequestStatus.pending.value,
            "swap_type": request.swap_type.value,
            "requester_offer": request.requester_offer,
            "requester_need": request.requester_need,
            "points_offered": request.points_offered if is_indirect else None,
            "points_reserved": points_reserved if is_indirect else None,
            "message": request.message,
            "responded_at": None,
            "conversation_id": None,
            "requester_confirmed": False,
            "recipient_confirmed": False,
            "requester_offer_skill_id": request.requester_offer_skill_id,
            "requester_need_skill_id": request.requester_need_skill_id,
        },
    )

    # Reserve points for indirect swaps
    if is_indirect and points_reserved > 0:
        success = _reserve_points(db, requester_uid, points_reserved, request_doc["id"])
        if not success:
            # Roll back the swap request
            db.update_swap_request(
                request_id=request_doc["id"],
                requester_uid=requester_uid,
                update_data={"status": SwapRequestStatus.cancelled.value},
            )
            raise HTTPException(status_code=400, detail="Insufficient points for this swap")

    requester_profile = db.get_profile(requester_uid)
    if recipient_profile.get("email_updates", True) and recipient_profile.get("email"):
        swap_type_text = "points-based" if is_indirect else "skill exchange"
        email_service.send_swap_request_notification(
            to_email=recipient_profile["email"],
            recipient_name=recipient_profile.get("display_name", "there"),
            requester_name=requester_profile.get("display_name", "Someone") if requester_profile else "Someone",
            requester_offers=request.requester_offer if not is_indirect else f"{points_reserved} points",
            requester_needs=request.requester_need,
            message=request.message,
            request_id=request_doc["id"],
        )

    # Create notification for recipient
    try:
        requester_name = requester_profile.get("display_name", "Someone") if requester_profile else "Someone"
        db.create_notification(
            recipient_uid=request.recipient_uid,
            data={
                "type": "swap_request",
                "title": "New Swap Request",
                "body": f"{requester_name} wants to swap with you",
                "sender_uid": requester_uid,
                "sender_name": requester_name,
                "related_id": request_doc["id"],
            },
        )
    except Exception:
        pass

    return _enrich_swap_request(request_doc)


@router.get("/incoming", response_model=List[SwapRequestResponse])
def get_incoming_requests(
    uid: str = Query(..., description="UID of the user"),
    status: Optional[SwapRequestStatus] = Query(None, description="Filter by status"),
):
    """Get swap requests sent TO the user (they are the recipient)."""
    db = get_db()
    items = db.query_incoming_requests(
        recipient_uid=uid,
        status=status.value if status else None,
    )
    return [_enrich_swap_request(item) for item in items]


@router.get("/outgoing", response_model=List[SwapRequestResponse])
def get_outgoing_requests(
    uid: str = Query(..., description="UID of the user"),
    status: Optional[SwapRequestStatus] = Query(None, description="Filter by status"),
):
    """Get swap requests sent BY the user (they are the requester)."""
    db = get_db()
    items = db.query_outgoing_requests(
        requester_uid=uid,
        status=status.value if status else None,
    )
    return [_enrich_swap_request(item) for item in items]


@router.post("/{request_id}/respond", response_model=SwapRequestResponse)
def respond_to_request(
    request_id: str,
    action: SwapRequestAction,
    uid: str = Query(..., description="UID of the responding user"),
):
    """
    Accept or decline a swap request.

    - Only the recipient can respond
    - If accepted: creates a conversation and updates the request
    - If declined and indirect swap: refunds reserved points to requester
    - Sends email notification to the requester about the decision
    """
    db = get_db()
    email_service = get_email_service()

    request_data = db.get_swap_request_by_id(request_id)
    if not request_data:
        raise HTTPException(status_code=404, detail="Swap request not found")

    if request_data["recipient_uid"] != uid:
        raise HTTPException(status_code=403, detail="Only the recipient can respond to this request")

    if request_data["status"] != SwapRequestStatus.pending.value:
        raise HTTPException(status_code=400, detail="This request has already been responded to")

    now = datetime.utcnow().isoformat()
    conversation_id = None
    is_indirect = request_data.get("swap_type") == SwapType.indirect.value

    if action.action == "accept":
        participant_uids = sorted([request_data["requester_uid"], request_data["recipient_uid"]])
        conv = db.create_conversation(
            data={
                "participant_uids": participant_uids,
                "swap_request_id": request_id,
                "last_message": None,
                "unread_counts": {
                    request_data["requester_uid"]: 0,
                    request_data["recipient_uid"]: 0,
                },
                "status": ConversationStatus.active.value,
            }
        )
        conversation_id = conv["id"]

        db.create_message(
            conversation_id=conversation_id,
            data={
                "sender_uid": "system",
                "content": "Swap accepted! You can now start chatting.",
                "sent_at": now,
                "read_at": None,
                "read_by": [],
                "type": "system",
            },
        )

        # Carry the requester's intro message into the chat
        intro_message = request_data.get("message")
        if intro_message:
            db.create_message(
                conversation_id=conversation_id,
                data={
                    "sender_uid": request_data["requester_uid"],
                    "content": intro_message,
                    "sent_at": now,
                    "read_at": None,
                    "read_by": [],
                    "type": "text",
                },
            )

        # Carry the recipient's accept message into the chat
        if action.message:
            db.create_message(
                conversation_id=conversation_id,
                data={
                    "sender_uid": uid,
                    "content": action.message,
                    "sent_at": now,
                    "read_at": None,
                    "read_by": [],
                    "type": "text",
                },
            )

        new_status = SwapRequestStatus.accepted.value
    else:
        # Declined - refund points for indirect swaps
        new_status = SwapRequestStatus.declined.value
        
        if is_indirect:
            points_reserved = request_data.get("points_reserved", 0)
            if points_reserved > 0:
                _refund_reserved_points(
                    db,
                    request_data["requester_uid"],
                    points_reserved,
                    request_id,
                )

    updated = db.update_swap_request(
        request_id=request_id,
        requester_uid=request_data["requester_uid"],
        update_data={
            "status": new_status,
            "responded_at": now,
            "conversation_id": conversation_id,
        },
    )

    requester_profile = db.get_profile(request_data["requester_uid"])
    recipient_profile = db.get_profile(uid)

    if requester_profile and requester_profile.get("email_updates", True) and requester_profile.get("email"):
        email_service.send_swap_response_notification(
            to_email=requester_profile["email"],
            requester_name=requester_profile.get("display_name", "there"),
            recipient_name=recipient_profile.get("display_name", "Someone") if recipient_profile else "Someone",
            accepted=(action.action == "accept"),
            conversation_id=conversation_id,
        )

    # Create notification for requester
    try:
        recipient_name = recipient_profile.get("display_name", "Someone") if recipient_profile else "Someone"
        notif_type = "swap_accepted" if action.action == "accept" else "swap_declined"
        notif_body = f"{recipient_name} {'accepted' if action.action == 'accept' else 'declined'} your swap request"
        db.create_notification(
            recipient_uid=request_data["requester_uid"],
            data={
                "type": notif_type,
                "title": "Swap Request Update",
                "body": notif_body,
                "sender_uid": uid,
                "sender_name": recipient_name,
                "related_id": request_id,
            },
        )
    except Exception:
        pass

    return _enrich_swap_request(updated)


@router.delete("/{request_id}")
def cancel_request(
    request_id: str,
    uid: str = Query(..., description="UID of the user cancelling"),
):
    """Cancel a pending swap request. Only the requester can cancel."""
    db = get_db()

    request_data = db.get_swap_request_by_id(request_id)
    if not request_data:
        raise HTTPException(status_code=404, detail="Swap request not found")

    if request_data["requester_uid"] != uid:
        raise HTTPException(status_code=403, detail="Only the requester can cancel this request")

    if request_data["status"] != SwapRequestStatus.pending.value:
        raise HTTPException(status_code=400, detail="Can only cancel pending requests")

    db.update_swap_request(
        request_id=request_id,
        requester_uid=uid,
        update_data={"status": SwapRequestStatus.cancelled.value},
    )

    return {"message": "Swap request cancelled", "id": request_id}


@router.get("/{request_id}", response_model=SwapRequestResponse)
def get_swap_request(
    request_id: str,
    uid: str = Query(..., description="UID of the requesting user"),
):
    """Get a specific swap request by ID."""
    db = get_db()

    request_data = db.get_swap_request_by_id(request_id)
    if not request_data:
        raise HTTPException(status_code=404, detail="Swap request not found")

    if uid not in [request_data["requester_uid"], request_data["recipient_uid"]]:
        raise HTTPException(status_code=403, detail="Not authorized to view this request")

    return _enrich_swap_request(request_data)


@router.post("/{request_id}/confirm-completion", response_model=SwapRequestResponse)
def confirm_completion(
    request_id: str,
    confirmation: SwapConfirmRequest,
    uid: str = Query(..., description="UID of the confirming user"),
):
    """
    Confirm swap completion. Both participants must confirm before points are awarded.

    1. Validates user is a participant and status is accepted
    2. Marks the caller's side as confirmed
    3. If BOTH confirmed: awards points, marks status=completed, sends system messages
    4. Returns updated swap request
    """
    db = get_db()

    swap_req = db.get_swap_request_by_id(request_id)
    if not swap_req:
        raise HTTPException(status_code=404, detail="Swap request not found")

    requester_uid = swap_req["requester_uid"]
    recipient_uid = swap_req["recipient_uid"]

    if uid not in [requester_uid, recipient_uid]:
        raise HTTPException(status_code=403, detail="Not a participant in this swap")

    if swap_req["status"] != SwapRequestStatus.accepted.value:
        raise HTTPException(
            status_code=400,
            detail=f"Can only complete accepted swaps (current status: {swap_req['status']})",
        )

    # Determine which side is confirming
    is_requester = uid == requester_uid
    confirm_field = "requester_confirmed" if is_requester else "recipient_confirmed"

    if swap_req.get(confirm_field, False):
        raise HTTPException(status_code=400, detail="You have already confirmed completion")

    update_data = {confirm_field: True}

    # Check if the OTHER side has already confirmed
    other_field = "recipient_confirmed" if is_requester else "requester_confirmed"
    both_confirmed = swap_req.get(other_field, False)

    conversation_id = swap_req.get("conversation_id")

    if both_confirmed:
        # BOTH confirmed — award points and mark completed
        points_earned = award_swap_points(
            db,
            request_id=request_id,
            requester_uid=requester_uid,
            recipient_uid=recipient_uid,
            hours=confirmation.hours,
            skill_level=confirmation.skill_level,
            notes=confirmation.notes,
        )
        update_data["status"] = SwapRequestStatus.completed.value

        # Send system messages
        if conversation_id:
            now = datetime.utcnow().isoformat()
            db.create_message(
                conversation_id=conversation_id,
                data={
                    "sender_uid": "system",
                    "content": f"Both parties confirmed! Swap completed — {points_earned} points awarded to each.",
                    "sent_at": now,
                    "read_at": None,
                    "read_by": [],
                    "type": "system",
                },
            )
    else:
        # First confirmation — send system message
        if conversation_id:
            confirmer_profile = db.get_profile(uid)
            confirmer_name = (confirmer_profile or {}).get("display_name", "A participant")
            now = datetime.utcnow().isoformat()
            db.create_message(
                conversation_id=conversation_id,
                data={
                    "sender_uid": "system",
                    "content": f"{confirmer_name} has confirmed the swap is complete.",
                    "sent_at": now,
                    "read_at": None,
                    "read_by": [],
                    "type": "system",
                },
            )

    updated = db.update_swap_request(
        request_id=request_id,
        requester_uid=requester_uid,
        update_data=update_data,
    )

    return _enrich_swap_request(updated)


@router.delete("/admin/{request_id}/purge")
def admin_purge_swap_request(request_id: str):
    """Admin endpoint: cascade-delete a swap request and all associated data."""
    db = get_db()

    swap = db.get_swap_request_by_id(request_id)
    if not swap:
        raise HTTPException(status_code=404, detail="Swap request not found")

    summary = {
        "swap_request_id": request_id,
        "messages_deleted": 0,
        "conversation_deleted": False,
        "notifications_deleted": 0,
    }

    # Delete conversation and messages if present
    conversation_id = swap.get("conversation_id")
    if conversation_id:
        try:
            summary["messages_deleted"] = db.delete_messages_for_conversation(
                conversation_id
            )
        except (AttributeError, Exception):
            pass
        try:
            db.delete_conversation(conversation_id)
            summary["conversation_deleted"] = True
        except (AttributeError, Exception):
            pass

    # Delete notifications referencing this swap
    try:
        summary["notifications_deleted"] = db.delete_notifications_for_swap(request_id)
    except (AttributeError, Exception):
        pass

    # Delete the swap request itself
    db.delete_swap_request(request_id, swap["uid"])

    return summary
