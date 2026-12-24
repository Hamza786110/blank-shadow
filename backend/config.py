from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

ENV_FILE = Path(__file__).resolve().parent.parent / ".env"

class Settings(BaseSettings):
    mongodb_uri: str
    mongodb_name: str = "blankshadow"
    jwt_secret: str
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    frontend_origins: list[str]
    frontend_url: str
    reset_token_expire_minutes: int = 30
    model_config = SettingsConfigDict(env_file=ENV_FILE)
    refresh_token_expire_days: int = 7
    cookie_secure: bool = False        # True in production (HTTPS)
    cookie_samesite: str = "lax"       # "none" in production (Vercel -> Render are different sites)
    
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str | None = None
    smtp_password: str | None = None
    email_from: str | None = None
    studio_email: str = "blankshadow19@gmail.com"
    admin_email: str = "blankshadow19@gmail.com"


settings = Settings()
