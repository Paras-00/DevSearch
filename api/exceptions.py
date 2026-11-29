from rest_framework.views import exception_handler
from rest_framework.response import Response

def custom_exception_handler(exc, context):
    """
    Standardizes DRF error responses into a predictable envelope:
    {
        "success": false,
        "error": {
            "status_code": 400,
            "message": "...",
            "details": {...}
        }
    }
    """
    response = exception_handler(exc, context)

    if response is not None:
        message = "An error occurred while processing your request."
        if isinstance(response.data, dict):
            if "detail" in response.data:
                message = str(response.data["detail"])
            elif "message" in response.data:
                message = str(response.data["message"])
            else:
                # First error message from validation errors
                for key, val in response.data.items():
                    if isinstance(val, list) and len(val) > 0:
                        message = f"{key}: {val[0]}"
                        break
        elif isinstance(response.data, list) and len(response.data) > 0:
            message = str(response.data[0])

        response.data = {
            "success": False,
            "error": {
                "status_code": response.status_code,
                "message": message,
                "details": response.data,
            }
        }

    return response
