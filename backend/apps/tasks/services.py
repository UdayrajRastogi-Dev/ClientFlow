from apps.notifications.services import create_notification
from .models import Task


def notify_task_assignment(task: Task, actor) -> None:
    if task.assigned_to and task.assigned_to_id != actor.id:
        create_notification(
            recipient=task.assigned_to,
            organization=task.organization,
            title="New Task Assigned",
            message=f"Task '{task.title}' (due {task.due_date}) was assigned to you.",
            notif_type="info",
            link="/tasks",
        )
