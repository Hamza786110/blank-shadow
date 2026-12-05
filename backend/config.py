# allows to read environment variables from .env file
from pydantic_settings import BaseSettings,SettingsConfigDict
from pathlib import Path

class Settings(BaseSettings):
    mongodb_uri: str
    mongodb_db_name: str = "blankshadow"

    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parent / ".env"
    )

settings = Settings() 

