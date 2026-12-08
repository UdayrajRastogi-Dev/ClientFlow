from .models import Notification


def create_notification(
    *,
    recipient,
    organization,
    title: str,
    message: str,
    notif_type: str = "info",
    link: str | None = None,
):
    if not recipient or not organization:
        return None

    prefs = getattr(recipient, "notification_preferences", None)
    if prefs and not prefs.in_app_assignments:
        return None

    return Notification.objects.create(
        recipient=recipient,
        organization=organization,
        title=title,
        message=message,
        type=notif_type,
        link=link,
    )
