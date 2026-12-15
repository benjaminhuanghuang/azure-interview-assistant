# JWT validation against Microsoft Entra External ID, plus role-based
# access control for the "user" and "admin" roles. See docs/auth.md for the
# design this implements: the api is a stateless resource server that only
# ever verifies a bearer token — it never participates in the login flow
# itself (that's Next.js's job, via Auth.js).
from __future__ import annotations

import json
import urllib.request
from dataclasses import dataclass, field
from functools import lru_cache

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient

from app.core.config import get_settings

bearer_scheme = HTTPBearer()


@lru_cache
def _jwks_client() -> PyJWKClient:
    # The JWKS URI isn't hardcoded: it's read from the tenant's own OIDC
    # discovery document, so a change on Microsoft's side (e.g. key rotation
    # infrastructure) doesn't require a code change here. PyJWKClient then
    # handles caching/rotation of the actual signing keys itself.
    settings = get_settings()
    with urllib.request.urlopen(settings.discovery_url, timeout=5) as response:
        discovery = json.load(response)
    return PyJWKClient(discovery["jwks_uri"])


@dataclass(frozen=True)
class CurrentUser:
    oid: str
    email: str | None
    roles: list[str] = field(default_factory=list)

    def has_role(self, role: str) -> bool:
        return role in self.roles


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> CurrentUser:
    settings = get_settings()
    token = credentials.credentials

    try:
        signing_key = _jwks_client().get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            audience=settings.entra_client_id,
            issuer=settings.issuer,
        )
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        ) from exc

    oid = claims.get("oid") or claims.get("sub")
    if not oid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token is missing a subject claim",
        )

    return CurrentUser(oid=oid, email=claims.get("email"), roles=claims.get("roles", []))


def require_role(role: str):
    """FastAPI dependency factory: `Depends(require_role("admin"))` on a route."""

    def _check(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if not user.has_role(role):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Requires the '{role}' role",
            )
        return user

    return _check
