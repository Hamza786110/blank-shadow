import logging
import time
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from fastapi.concurrency import run_in_threadpool

from backend.auth.dependencies import get_admin_user, get_current_user
from backend.config import settings
from backend.db.database import get_db
from backend.schemas.orders import OrderNotice
from backend.service.email_service import send_email
from backend.service.order_notice_service import build_notice

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/orders", tags=["orders"])

_recent: dict[str, list[float]] = {}      # user id -> times of their recent notices (keeps the studio inbox safe from floods)


def _throttle(user_id: str, limit: int = 10, window: int = 3600) -> None:
    now = time.time()
    times = [t for t in _recent.get(user_id, []) if now - t < window]
    if len(times) >= limit:
        raise HTTPException(status_code=429, detail="Too many requests. Please try again later.")
    _recent[user_id] = times + [now]


@router.post("/notify")
async def notify_studio(data: OrderNotice, user: dict = Depends(get_current_user)):
    """Emails the studio an order request or a cancellation request, from our own mail account."""
    if not (settings.smtp_user and settings.smtp_password and settings.email_from):
        # send_email would only print to the terminal in this case: say so instead of pretending it was sent
        raise HTTPException(status_code=503, detail="Email is not configured on the server.")
    _throttle(str(user["_id"]))
    existing = await get_db().orders.find_one({"order_id": data.order_id})
    if existing and existing.get("user_id") != str(user["_id"]):
        raise HTTPException(status_code=409, detail="Order ID already exists.")
    subject, body = build_notice(data, user)
    try:
        # send BEFORE answering (not as a background task) so the buyer is told the truth,
        # and so it also works on serverless hosts that pause work after the response
        await run_in_threadpool(send_email, settings.studio_email, subject, body, data.details.email)
    except Exception:
        logger.exception("Could not email the studio about %s", data.order_id)
        raise HTTPException(status_code=502, detail="Could not send the email to the studio.")
    order = data.model_dump(mode="json")
    order.update({
        "order_id": data.order_id,
        "user_id": str(user["_id"]),
        "placed_at": data.placed_at or datetime.now(timezone.utc).isoformat(),
        "status": "Request sent" if data.kind == "order" else "Cancellation requested",
        "updated_at": datetime.now(timezone.utc),
    })
    await get_db().orders.update_one(
        {"order_id": data.order_id}, {"$set": order}, upsert=True
    )
    print(f"[orders] {data.kind} email for {data.order_id} sent to {settings.studio_email}")
    return {"message": "The studio has been notified."}


@router.get("/admin")
async def list_orders_for_developer(user: dict = Depends(get_admin_user)):
    cursor = get_db().orders.find({}, {"_id": 0}).sort("placed_at", -1).limit(500)
    return await cursor.to_list(length=500)


@router.post("/admin/{order_id}/cancel")
async def cancel_order_for_developer(order_id: str, user: dict = Depends(get_admin_user)):
    order = await get_db().orders.find_one({"order_id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    if order.get("status") == "Cancelled":
        return {"message": "Order was already cancelled.", "notification_sent": bool(order.get("cancel_notification_sent"))}

    now = datetime.now(timezone.utc)
    await get_db().orders.update_one(
        {"_id": order["_id"]},
        {"$set": {"status": "Cancelled", "cancelled_at": now, "cancelled_by": str(user["_id"]), "updated_at": now}},
    )

    notification_sent = False
    if settings.smtp_user and settings.smtp_password and settings.email_from:
        try:
            await run_in_threadpool(
                send_email,
                order["details"]["email"],
                f"Order {order_id} cancelled",
                f"Hello {order['details']['name']},\n\nYour order request {order_id} has been cancelled by the studio. No payment was taken.\n\nIf you have questions, reply to this email.\n\nBlank Shadow",
                settings.email_from,
            )
            notification_sent = True
        except Exception:
            logger.exception("Order %s was cancelled, but buyer notification failed", order_id)
    await get_db().orders.update_one(
        {"_id": order["_id"]}, {"$set": {"cancel_notification_sent": notification_sent}}
    )
    return {"message": "Order cancelled.", "notification_sent": notification_sent}
