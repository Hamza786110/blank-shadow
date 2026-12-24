import logging
import smtplib
from email.message import EmailMessage

from backend.config import settings

logger = logging.getLogger(__name__)


def send_email(to: str, subject: str, body: str, reply_to: str | None = None) -> None:
    # Dev fallback: no SMTP credentials, so print instead of sending
    if not (settings.smtp_user and settings.smtp_password and settings.email_from):
        logger.warning("SMTP not configured. Email NOT sent.")
        print(f"\n--- DEV EMAIL ---\nTo: {to}\nSubject: {subject}\n\n{body}\n-----------------\n")
        return

    msg = EmailMessage()
    msg["From"] = settings.email_from
    msg["To"] = to
    msg["Subject"] = subject
    if reply_to:
        msg["Reply-To"] = reply_to          # pressing Reply goes straight to the buyer
    msg.set_content(body)

    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as server:
            server.starttls()
            server.login(settings.smtp_user, settings.smtp_password)
            server.send_message(msg)
        logger.info("Email sent to %s", to)
    except smtplib.SMTPAuthenticationError:
        logger.error("SMTP login failed: check SMTP_USER and the app password")
        raise
    except Exception as e:
        logger.error("Failed to send email to %s: %s", to, e)
        raise


def send_reset_email(to_email: str, token: str) -> None:
    link = f"{settings.frontend_url}/reset-password.html#token={token}"
    body = (
        "Hi,\n\n"
        "We received a request to reset your Blank Shadow password.\n"
        "Click the link below to choose a new one:\n\n"
        f"{link}\n\n"
        f"This link expires in {settings.reset_token_expire_minutes} minutes "
        "and can only be used once.\n\n"
        "If you didn't ask for this, you can ignore this email. "
        "Your password won't change.\n\n"
        "Blank Shadow"
    )
    send_email(to_email, "Reset your Blank Shadow password", body)
