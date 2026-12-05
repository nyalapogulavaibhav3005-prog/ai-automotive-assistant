from pydantic import BaseModel, EmailStr, Field

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

class UserResponse(BaseModel):
    id: int
    email: str
    is_admin: bool

class ChatRequest(BaseModel):
    question: str = Field(min_length=3, max_length=2000)

class SourceResponse(BaseModel):
    document: str
    page: int | None
    excerpt: str

class ChatResponse(BaseModel):
    answer: str
    sources: list[SourceResponse]
