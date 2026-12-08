from datetime import timedelta
from celery import shared_task
from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone
from apps.notifications.models import Notification


@shared_task
def notify_team_invitation(invitation_id):
    from apps.teams.models import TeamInvitation

    invitation = (
        TeamInvitation.objects.select_related("organization", "invited_by")
        .filter(id=invitation_id)
        .first()
    )
    if not invitation:
        return

    invite_url = f"{settings.FRONTEND_URL}/login"
    send_mail(
        subject=f"You're invited to {invitation.organization.name} on ClientFlow",
        message=(
            f"Hello {invitation.first_name},\n\n"
            f"You have been invited to join {invitation.organization.name} on ClientFlow "
            f"as a {invitation.role}.\n"
            f"Sign in at: {invite_url}\n"
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[invitation.email],
        fail_silently=True,
    )


@shared_task
def dispatch_task_deadline_reminders():
    from apps.tasks.models import Task

    today = timezone.localdate()
    tomorrow = today + timedelta(days=1)

    due_tasks = (
        Task.objects.select_related("assigned_to", "organization")
        .filter(
            assigned_to__isnull=False,
            due_date__lte=tomorrow,
        )
        .exclude(status__in=["completed", "cancelled"])
    )

    created = 0
    for task in due_tasks:
        is_overdue = task.due_date < today
        title = "Overdue Task Reminder" if is_overdue else "Upcoming Task Deadline"
        already_notified = Notification.objects.filter(
            recipient=task.assigned_to,
            title=title,
            message__contains=task.title,
            created_at__date=today,
        ).exists()
        if already_notified:
            continue

        Notification.objects.create(
            recipient=task.assigned_to,
            organization=task.organization,
            title=title,
            message=f"Task '{task.title}' is due on {task.due_date}.",
            type="warning" if is_overdue else "info",
            link="/tasks",
        )
        created += 1

    return created
