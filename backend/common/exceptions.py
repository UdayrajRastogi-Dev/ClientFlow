from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler
from django.core.exceptions import ValidationError as DjangoValidationError


def custom_exception_handler(exc, context):
    if isinstance(exc, DjangoValidationError):
        data = {"detail": exc.messages[0] if exc.messages else "Validation error."}
        return Response(data, status=status.HTTP_400_BAD_REQUEST)

    response = exception_handler(exc, context)
    if response is None:
        return response

    # Ensure consistent error dictionary shape compatible with frontend getApiErrorMessage
    if isinstance(response.data, list):
        response.data = {"detail": str(response.data[0]) if response.data else "Request failed."}

    return response
