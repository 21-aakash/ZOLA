from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_publishable_key: str = ""
    supabase_service_role_key: str = ""
    supabase_secret_key: str = ""
    database_url: str = ""
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    groq_api_key: str = ""
    openrouter_api_key: str = ""
    cors_origins: str = "http://localhost:5173,http://localhost:3000"

    @property
    def effective_anon_key(self) -> str:
        return self.supabase_anon_key or self.supabase_publishable_key

    @property
    def effective_service_key(self) -> str:
        return (
            self.supabase_service_role_key
            or self.supabase_secret_key
            or self.effective_anon_key
        )

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
