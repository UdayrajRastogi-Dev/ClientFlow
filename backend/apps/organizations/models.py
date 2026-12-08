from django.db import models
from common.utilities import validate_image_upload


class Organization(models.Model):
    name = models.CharField(max_length=255, db_index=True)
    logo = models.ImageField(
        upload_to="organizations/logos/",
        null=True,
        blank=True,
        validators=[validate_image_upload],
    )
    email = models.EmailField(blank=True, default="")
    phone = models.CharField(max_length=50, blank=True, default="")
    website = models.URLField(blank=True, default="")
    industry = models.CharField(max_length=120, blank=True, default="")
    address = models.CharField(max_length=500, blank=True, default="")
    timezone = models.CharField(max_length=64, default="UTC")
    currency = models.CharField(max_length=10, default="USD")
    fiscal_year_start = models.CharField(max_length=20, blank=True, default="January")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        indexes = [
            models.Index(fields=["name"]),
        ]

    def __str__(self):
        return self.name
