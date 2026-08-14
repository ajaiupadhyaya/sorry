from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Smart Outreach Dashboard"
    env: str = "dev"
    cors_origins: str = "http://localhost:5173"

    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/outreach"

    jwt_secret: str = "dev-secret-change-me"
    jwt_algorithm: str = "HS256"
    access_token_exp_minutes: int = 60 * 24 * 7  # 7 days

    encryption_key: str = "dev-encryption-key-change-me"  # used to encrypt API keys at rest

    hunter_api_key: str | None = None

    google_client_id: str | None = None
    google_client_secret: str | None = None
    app_base_url: str = "http://localhost:8000"  # Gmail OAuth redirect
    frontend_url: str = "http://localhost:5173"  # Redirect after OAuth


settings = Settings()

