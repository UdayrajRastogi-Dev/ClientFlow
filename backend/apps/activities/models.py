from django.conf import settings
from django.db import models
from django.utils import timezone


class Activity(models.Model):
    TYPE_CHOICES = [
        ("call", "Call"),
        ("meeting", "Meeting"),
        ("email", "Email"),
        ("note", "Note"),
        ("follow_up", "Follow-up"),
    ]

    organization = models.ForeignKey(
        "organizations.Organization",
        on_delete=models.CASCADE,
        related_name="activities",
    )
    type = models.CharField(
        max_length=20, choices=TYPE_CHOICES, default="call", db_index=True
    )
    subject = models.CharField(max_length=255, db_index=True)
    description = models.TextField(blank=True, default="")
    occurred_at = models.DateTimeField(default=timezone.now, db_index=True)
    duration_minutes = models.PositiveIntegerField(null=True, blank=True)
    outcome = models.CharField(max_length=255, blank=True, default="")
    is_completed = models.BooleanField(default=True)
    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="activities",
    )
    lead = models.ForeignKey(
        "leads.Lead",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="activities",
    )
    contact = models.ForeignKey(
        "contacts.Contact",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="activities",
    )
    company = models.ForeignKey(
        "companies.Company",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="activities",
    )
    deal = models.ForeignKey(
        "deals.Deal",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="activities",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Activities"
        ordering = ["-occurred_at", "-created_at"]
        indexes = [
            models.Index(fields=["organization", "type", "occurred_at"]),
            models.Index(fields=["organization", "occurred_at"]),
        ]

    @property
    def entity_name(self):
        if self.deal:
            return self.deal.title
        if self.contact:
            return self.contact.full_name
        if self.company:
            return self.company.name
        if self.lead:
            return self.lead.name
        return ""

    def __str__(self):
        return f"[{self.type}] {self.subject}"
