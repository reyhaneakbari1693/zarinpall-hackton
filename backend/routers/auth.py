import os
import json
from fastapi import APIRouter, HTTPException, status, Depends
from pydantic import BaseModel
from typing import Optional
from backend.auth.security import (
    USERS_DB,
    verify_password,
    create_access_token,
    get_current_user,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

SECURITY_CONFIG_FILE = os.path.join(os.path.dirname(__file__), "..", "..", "data", "admin_security_config.json")

def get_admin_security_config() -> dict:
    if os.path.exists(SECURITY_CONFIG_FILE):
        try:
            with open(SECURITY_CONFIG_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return {"custom_admin_login_path": "/admin/login"}

def save_admin_security_config(cfg: dict):
    os.makedirs(os.path.dirname(SECURITY_CONFIG_FILE), exist_ok=True)
    with open(SECURITY_CONFIG_FILE, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)

class LoginRequest(BaseModel):
    username: str
    password: str
    expected_role: Optional[str] = None  # 'merchant' or 'admin'

class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    username: str
    full_name: str
    merchant_key: Optional[str] = None

class AdminUrlRequest(BaseModel):
    custom_path: str

@router.post("/login", response_model=LoginResponse)
def login(req: LoginRequest):
    user = USERS_DB.get(req.username.strip())
    if not user or not verify_password(req.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="نام کاربری یا کلمه عبور وارد شده نادرست است",
        )

    # STRICT ROLE ENFORCEMENT WITHOUT LEAKING ADMIN ROLES TO PUBLIC USERS
    if req.expected_role:
        if req.expected_role == "merchant" and user["role"] == "admin":
            # Disguise as standard invalid credentials to prevent role enumeration
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="نام کاربری یا کلمه عبور وارد شده نادرست است",
            )
        elif req.expected_role == "admin" and user["role"] == "merchant":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="این حساب کاربری متعلق به پذیرنده تجاری است و اجازه دسترسی به پرتال مدیریت پلتفرم را ندارد.",
            )
    
    token_data = {
        "sub": user["username"],
        "role": user["role"],
        "email": user["email"],
        "full_name": user["full_name"],
        "merchant_key": user["merchant_key"]
    }
    access_token = create_access_token(token_data)
    
    return LoginResponse(
        access_token=access_token,
        role=user["role"],
        username=user["username"],
        full_name=user["full_name"],
        merchant_key=user["merchant_key"]
    )

@router.get("/admin-login-url")
def get_admin_login_url():
    cfg = get_admin_security_config()
    return cfg

@router.post("/admin-login-url")
def update_admin_login_url(req: AdminUrlRequest):
    clean_path = req.custom_path.strip()
    if not clean_path.startswith("/"):
        clean_path = "/" + clean_path
    
    cfg = {"custom_admin_login_path": clean_path}
    save_admin_security_config(cfg)
    return {"status": "success", "custom_admin_login_path": clean_path, "message": "آدرس اختصاصی لاگین ادمین با موفقیت به‌روزرسانی شد."}

@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "username": current_user.get("username"),
        "email": current_user.get("email"),
        "full_name": current_user.get("full_name"),
        "role": current_user.get("role"),
        "merchant_key": current_user.get("merchant_key")
    }
