from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import TeamInvitationViewSet, TeamMemberViewSet

team_router = DefaultRouter()
team_router.register("", TeamMemberViewSet, basename="team-member")

teams_router = DefaultRouter()
teams_router.register("members", TeamMemberViewSet, basename="teams-member")
teams_router.register("invitations", TeamInvitationViewSet, basename="teams-invitation")

urlpatterns = [
    path("team/", include(team_router.urls)),
    path("teams/", include(teams_router.urls)),
    path("teams/", TeamMemberViewSet.as_view({"get": "list"}), name="teams-root"),
]
