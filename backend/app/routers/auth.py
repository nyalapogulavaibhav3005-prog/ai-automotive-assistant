from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.db import get_db
from app.models import User
from app.schemas import LoginRequest, RegisterRequest, TokenResponse, UserResponse
from app.core.security import create_access_token, get_current_user, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", response_model=UserResponse, status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=409, detail="Account already exists")
    # The first account is the bootstrap administrator; later accounts are regular users.
    has_admin = db.scalar(select(User.id).where(User.is_admin.is_(True)).limit(1))
    user = User(email=email, password_hash=hash_password(payload.password), is_admin=has_admin is None)
    db.add(user)
    db.commit()
    db.refresh(user)
    return UserResponse(id=user.id, email=user.email, is_admin=user.is_admin)

@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email or password")
    return TokenResponse(access_token=create_access_token(user.id))

@router.get("/me", response_model=UserResponse)
def get_me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # One-time bootstrap for installations where an account existed before this feature.
    has_admin = db.scalar(select(User.id).where(User.is_admin.is_(True)).limit(1))
    if has_admin is None:
        user.is_admin = True
        db.commit()
        db.refresh(user)
    return UserResponse(id=user.id, email=user.email, is_admin=user.is_admin)
