from django.db import transaction
from django.utils import timezone
from apps.activities.models import Activity
from apps.companies.models import Company
from apps.contacts.models import Contact
from apps.notifications.services import create_notification
from .models import Lead


def notify_lead_assignment(lead: Lead, actor) -> None:
    if lead.assigned_to and lead.assigned_to_id != actor.id:
        create_notification(
            recipient=lead.assigned_to,
            organization=lead.organization,
            title="New Lead Assigned",
            message=f"{lead.name} ({lead.company or lead.email}) was assigned to you.",
            notif_type="info",
            link=f"/leads/{lead.id}",
        )


@transaction.atomic
def convert_lead_to_contact(lead: Lead, actor) -> dict:
    if lead.status == "converted":
        existing_contact = Contact.objects.filter(
            organization=lead.organization, email__iexact=lead.email
        ).first()
        return {
            "detail": "Lead is already converted.",
            "contact_id": existing_contact.id if existing_contact else None,
        }

    company_obj = None
    if lead.company.strip():
        company_obj, _ = Company.objects.get_or_create(
            organization=lead.organization,
            name__iexact=lead.company.strip(),
            defaults={
                "name": lead.company.strip(),
                "owner": lead.assigned_to or actor,
            },
        )

    parts = lead.name.strip().split(None, 1)
    first_name = parts[0] if parts else lead.name
    last_name = parts[1] if len(parts) > 1 else "-"

    contact = Contact.objects.filter(
        organization=lead.organization, email__iexact=lead.email
    ).first()
    if contact is None:
        contact = Contact.objects.create(
            organization=lead.organization,
            first_name=first_name,
            last_name=last_name,
            email=lead.email,
            phone=lead.phone,
            job_title=lead.job_title,
            company=company_obj,
            owner=lead.assigned_to or actor,
            description=lead.description,
            notes=lead.notes,
        )
    elif company_obj and contact.company_id is None:
        contact.company = company_obj
        contact.save(update_fields=["company", "updated_at"])

    lead.status = "converted"
    lead.save(update_fields=["status", "updated_at"])

    Activity.objects.create(
        organization=lead.organization,
        type="note",
        subject=f"Lead converted to contact: {contact.full_name}",
        description=f"Converted lead {lead.name} ({lead.email}) to contact.",
        occurred_at=timezone.now(),
        is_completed=True,
        performed_by=actor,
        lead=lead,
        contact=contact,
        company=company_obj,
    )

    return {
        "detail": "Lead converted to contact successfully.",
        "contact_id": contact.id,
        "company_id": company_obj.id if company_obj else None,
    }
