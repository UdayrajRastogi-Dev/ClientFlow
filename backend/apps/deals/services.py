from django.db import transaction
from django.utils import timezone
from apps.notifications.services import create_notification
from .models import Deal, DealStageHistory


def record_stage_transition(deal: Deal, from_stage: str, to_stage: str, actor) -> None:
    DealStageHistory.objects.create(
        deal=deal,
        from_stage=from_stage,
        to_stage=to_stage,
        changed_by=actor,
    )
    if deal.assigned_to and deal.assigned_to_id != actor.id and from_stage:
        create_notification(
            recipient=deal.assigned_to,
            organization=deal.organization,
            title="Deal Stage Updated",
            message=f"'{deal.title}' moved from {from_stage.title()} to {to_stage.title()}.",
            notif_type="success" if to_stage == "won" else "info",
            link="/pipeline",
        )


def notify_deal_assignment(deal: Deal, actor) -> None:
    if deal.assigned_to and deal.assigned_to_id != actor.id:
        create_notification(
            recipient=deal.assigned_to,
            organization=deal.organization,
            title="Deal Assigned to You",
            message=f"Deal '{deal.title}' (${deal.value}) was assigned to you.",
            notif_type="info",
            link="/pipeline",
        )


@transaction.atomic
def transition_deal_stage(deal: Deal, new_stage: str, actor) -> Deal:
    prev_stage = deal.stage
    if new_stage == prev_stage:
        return deal

    deal.stage = new_stage
    deal.probability = Deal.STAGE_DEFAULT_PROBABILITY.get(new_stage, deal.probability)
    deal.closed_at = timezone.now() if new_stage in {"won", "lost"} else None
    deal.save(update_fields=["stage", "probability", "closed_at", "updated_at"])
    record_stage_transition(deal, prev_stage, new_stage, actor)
    return deal
