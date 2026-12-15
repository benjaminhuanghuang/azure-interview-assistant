# App settings loaded from environment variables / Key Vault.
from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache


@dataclass(frozen=True)
class Settings:
    # Shared with apps/web's API_JWT_SECRET — see docs/auth.md's "Backend"
    # section for why this api verifies a token web signs itself, rather
    # than validating a third-party IdP's token directly.
    api_jwt_secret: str


@lru_cache
def get_settings() -> Settings:
    return Settings(
        api_jwt_secret=os.environ["AUTH_API_JWT_SECRET"],
    )
