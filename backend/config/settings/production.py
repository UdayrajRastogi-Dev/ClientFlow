import os
from django.core.exceptions import ImproperlyConfigured
from .base import *  # noqa: F401, F403
from .base import SECRET_KEY

DEBUG = False

if SECRET_KEY.startswith("django-insecure-"):
    raise ImproperlyConfigured("A secure SECRET_KEY environment variable is required in production.")

if not os.environ.get("DB_PASSWORD"):
    raise ImproperlyConfigured("DB_PASSWORD environment variable must be set in production.")

SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = "DENY"
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
