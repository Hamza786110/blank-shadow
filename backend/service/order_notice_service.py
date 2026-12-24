import re
from datetime import datetime, timedelta, timezone

from backend.config import settings
from backend.schemas.orders import OrderNotice

IST = timezone(timedelta(hours=5, minutes=30))


def inr(n: int) -> str:
    """472000 -> ₹4,72,000 (Indian digit grouping)."""
    s = str(abs(int(n)))
    if len(s) > 3:
        head, tail, parts = s[:-3], s[-3:], []
        while len(head) > 2:
            parts.insert(0, head[-2:])
            head = head[:-2]
        if head:
            parts.insert(0, head)
        s = ",".join(parts + [tail])
    return "₹" + s


def _one_line(text: str, limit: int = 80) -> str:
    return re.sub(r"[\x00-\x1f\x7f]+", " ", text).strip()[:limit]    # no line breaks in a subject


def _when(iso: str) -> str:
    try:
        return datetime.fromisoformat(iso.replace("Z", "+00:00")).astimezone(IST).strftime("%d %b %Y, %I:%M %p IST")
    except ValueError:
        return iso or "unknown"


def build_notice(data: OrderNotice, user: dict) -> tuple[str, str]:
    """The subject and plain-text body of the email to the studio."""
    d = data.details
    cancel = data.kind == "cancel"
    subject = f"{'CANCEL REQUEST' if cancel else 'Order request'} {data.order_id} · {_one_line(d.name)} · {inr(data.total)}"

    site = settings.frontend_url.rstrip("/")
    paintings = "\n".join(
        f"  {n}. {i.title} ({', '.join(str(x) for x in (i.medium, i.year) if x)}) - {inr(i.price)}\n"
        f"     {site}/painting.html?slug={i.slug}"
        for n, i in enumerate(data.items, 1)
    )
    headline = ("THE BUYER ASKS TO CANCEL THIS ORDER.\nPlease cancel it and reply to the buyer to confirm."
                if cancel else
                "NEW ORDER REQUEST.\nNothing has been charged. Please confirm the painting is available, "
                "then contact the buyer to complete the payment.")
    developer_action = (
        f"DEVELOPER: To {'review this cancellation request' if cancel else 'manage this order'}, sign in with the developer account and open:\n"
        f"{site}/admin-orders.html?order={data.order_id}\n"
        "Then choose ‘Cancel this order’ and confirm.\n\n"
    )
    body = (
        f"{headline}\n\n"
        f"{developer_action}"
        f"Order:    {data.order_id}\n"
        f"Placed:   {_when(data.placed_at)}\n"
        f"Payment:  {data.method or 'not chosen'} (preferred)\n\n"
        f"PAINTINGS\n{paintings}\n\n"
        f"Total:    {inr(data.total)}\n\n"
        f"BUYER\n"
        f"  Name:     {d.name}\n"
        f"  Email:    {d.email}\n"
        f"  Phone:    {d.phone}\n"
        f"  Address:  {d.address}\n"
        f"  Note:     {d.note or '(none)'}\n\n"
        f"Logged-in account: {user.get('name', '')} <{user.get('email', '')}>\n\n"
        "Press Reply to write to the buyer.\n"
    )
    return subject, body
