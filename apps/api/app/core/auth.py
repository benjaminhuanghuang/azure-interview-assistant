# JWT validation, plus role-based access control for the "user" and
# "admin" roles. The api is a stateless resource server: it never handles
# a login flow, only a bearer token (apps/web/auth.ts mints it after
# Google/GitHub sign-in — see docs/auth.md's "Backend" section for why
# this verifies with a shared secret (HS256) instead of a public JWKS
# (RS256): Google/GitHub access tokens aren't JWTs an independent party
# can verify, unlike the Entra-based design this replaced).
from __future__ import annotations

from dataclasses import dataclass, field

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import get_settings

bearer_scheme = HTTPBearer()


@dataclass(frozen=True)
class CurrentUser:
    sub: str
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
        claims = jwt.decode(
            token,
            settings.api_jwt_secret,
            algorithms=["HS256"],
            audience="interview-assistant-api",
            issuer="interview-assistant-web",
        )
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        ) from exc

    sub = claims.get("sub")
    if not sub:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token is missing a subject claim",
        )

    return CurrentUser(sub=sub, email=claims.get("email"), roles=claims.get("roles", []))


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
