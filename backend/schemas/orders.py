from typing import Literal
from pydantic import BaseModel, EmailStr, Field


class OrderItem(BaseModel):
    slug: str = Field(min_length=1, max_length=100)
    title: str = Field(min_length=1, max_length=200)
    price: int = Field(ge=0, le=100_000_000)
    medium: str = Field(default="", max_length=100)
    year: int | str | None = None


class BuyerDetails(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    phone: str = Field(min_length=3, max_length=40)
    address: str = Field(min_length=3, max_length=600)
    note: str = Field(default="", max_length=1000)


class OrderNotice(BaseModel):
    """What the website sends when a buyer places or cancels an order request."""
    kind: Literal["order", "cancel"]
    order_id: str = Field(min_length=3, max_length=40, pattern=r"^[A-Za-z0-9-]+$")
    placed_at: str = Field(default="", max_length=40)
    items: list[OrderItem] = Field(min_length=1, max_length=20)
    details: BuyerDetails
    method: str = Field(default="", max_length=40)
    total: int = Field(ge=0, le=1_000_000_000)