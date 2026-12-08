import logging
from django.core.exceptions import ValidationError
from PIL import Image

logger = logging.getLogger(__name__)

MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP", "GIF"}


def validate_image_upload(file_obj):
    if not file_obj:
        return
    if file_obj.size > MAX_IMAGE_SIZE_BYTES:
        raise ValidationError("Image file size must not exceed 5 MB.")
    try:
        img = Image.open(file_obj)
        img.verify()
        if img.format not in ALLOWED_IMAGE_FORMATS:
            raise ValidationError("Unsupported image format. Use JPEG, PNG, WEBP, or GIF.")
        file_obj.seek(0)
    except ValidationError:
        raise
    except Exception as exc:
        raise ValidationError("Invalid image file.") from exc


def safe_delay_task(task_func, *args, **kwargs):
    """
    Enqueue a Celery task asynchronously; if Redis/broker is unavailable in
    local non-Celery execution, log and run synchronously as a safe fallback.
    """
    try:
        return task_func.delay(*args, **kwargs)
    except Exception as exc:
        logger.warning("Celery broker unavailable (%s); running task inline.", exc)
        return task_func(*args, **kwargs)
