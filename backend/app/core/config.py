from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    app_name: str = "Hyundai AI Automotive Assistant"
    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/hyundai_assistant"
    jwt_secret: str = "change-this-secret"
    jwt_expire_minutes: int = 1440
    cors_origins: str = "http://localhost:3000"
    max_upload_mb: int = 20
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    llm_api_key: str = ""
    llm_base_url: str = "https://api.openai.com/v1"
    llm_model: str = "gpt-4o-mini"
    top_k: int = 5
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", case_sensitive=False)
    @property
    def allowed_origins(self) -> list[str]:
        return [x.strip() for x in self.cors_origins.split(",") if x.strip()]

@lru_cache
def get_settings() -> Settings:
    return Settings()

settings = get_settings()
