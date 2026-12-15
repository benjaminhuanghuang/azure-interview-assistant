# App settings loaded from environment variables / Key Vault.
from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache


@dataclass(frozen=True)
class Settings:
    entra_tenant_id: str
    entra_client_id: str

    @property
    def issuer(self) -> str:
        # Fixed URL shape for an Entra External ID (CIAM) tenant, not a guess:
        # `ciamlogin.com` (not `login.microsoftonline.com`, that's for
        # workforce tenants) + `/v2.0` for the v2 identity platform endpoint.
        # Must match the JWT's `iss` claim exactly, or verification in
        # auth.py fails with InvalidIssuerError. See docs/auth.md.
        return f"https://{self.entra_tenant_id}.ciamlogin.com/{self.entra_tenant_id}/v2.0"

    @property
    def discovery_url(self) -> str:
        # OIDC discovery document for this tenant/issuer; auth.py reads its
        # `jwks_uri` field from this at runtime instead of hardcoding it.
        return f"{self.issuer}/.well-known/openid-configuration"


@lru_cache
def get_settings() -> Settings:
    return Settings(
        entra_tenant_id=os.environ["AUTH_ENTRA_TENANT_ID"],
        entra_client_id=os.environ["AUTH_ENTRA_CLIENT_ID"],
    )
