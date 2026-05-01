from firebase_admin import auth
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from .firebase import get_firebase_app


class FirebaseUser:
    """Minimal user object populated from a verified Firebase ID token."""
    def __init__(self, decoded_token):
        self.uid = decoded_token["uid"]
        self.email = decoded_token.get("email", "")
        self.is_authenticated = True


class FirebaseAuthentication(BaseAuthentication):
    def authenticate(self, request):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return None

        id_token = auth_header.split("Bearer ")[1].strip()
        try:
            get_firebase_app()
            decoded = auth.verify_id_token(id_token)
        except Exception:
            raise AuthenticationFailed("Invalid or expired Firebase token.")

        return (FirebaseUser(decoded), None)
