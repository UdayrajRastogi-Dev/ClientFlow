from django.contrib import admin
from .models import NotificationPreferences, PasswordResetToken, User

admin.site.register(User)
admin.site.register(PasswordResetToken)
admin.site.register(NotificationPreferences)
