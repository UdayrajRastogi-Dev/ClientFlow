import os
from celery import Celery
from celery.schedules import crontab

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.development")

app = Celery("clientflow")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()

app.conf.beat_schedule = {
    "check-upcoming-and-overdue-tasks-hourly": {
        "task": "apps.notifications.tasks.dispatch_task_deadline_reminders",
        "schedule": crontab(minute=0),
    },
}
