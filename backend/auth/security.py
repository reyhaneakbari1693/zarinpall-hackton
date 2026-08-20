import os
import hashlib
import hmac
import jwt
from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, Any
from fastapi import HTTPException, status, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "zarinpal_merchant_intelligence_super_secret_jwt_key_2026")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

security_bearer = HTTPBearer(auto_error=False)

def hash_password(password: str) -> str:
    # Standard SHA-256 with HMAC secret salt for high performance & universal Python 3.14 compatibility
    salt = "zarinpal_salt_2026"
    return hmac.new(salt.encode("utf-8"), password.encode("utf-8"), hashlib.sha256).hexdigest()

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return hmac.compare_digest(hash_password(plain_password), hashed_password)

# Seeded users for the platform
USERS_DB = {
    "admin": {
        "username": "admin",
        "email": "admin@zarinpal.com",
        "full_name": "مدیر ارشد پلتفرم زرین‌پال",
        "hashed_password": hash_password("admin123"),
        "role": "admin",
        "merchant_key": None
    },
    "admin@zarinpal.com": {
        "username": "admin",
        "email": "admin@zarinpal.com",
        "full_name": "مدیر ارشد پلتفرم زرین‌پال",
        "hashed_password": hash_password("admin123"),
        "role": "admin",
        "merchant_key": None
    },
    "M145": {
        "username": "M145",
        "email": "merchant@zarinpal.com",
        "full_name": "فروشگاه پذیرنده M145",
        "hashed_password": hash_password("merchant123"),
        "role": "merchant",
        "merchant_key": "M145"
    },
    "merchant@zarinpal.com": {
        "username": "M145",
        "email": "merchant@zarinpal.com",
        "full_name": "فروشگاه پذیرنده M145",
        "hashed_password": hash_password("merchant123"),
        "role": "merchant",
        "merchant_key": "M145"
    }
}

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str) -> Dict[str, Any]:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="توکن نامعتبر است یا منقضی شده است",
            headers={"WWW-Authenticate": "Bearer"},
        )

def get_current_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_bearer)) -> Dict[str, Any]:
    if not credentials:
        return {
            "username": "M145",
            "email": "merchant@zarinpal.com",
            "full_name": "فروشگاه پذیرنده M145",
            "role": "merchant",
            "merchant_key": "M145"
        }
    token = credentials.credentials
    payload = decode_access_token(token)
    username: str = payload.get("sub")
    if username is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="اطلاعات کاربری در توکن یافت نشد")
    
    user = USERS_DB.get(username)
    if user is None:
        return {
            "username": username,
            "email": payload.get("email", ""),
            "full_name": payload.get("full_name", username),
            "role": payload.get("role", "merchant"),
            "merchant_key": payload.get("merchant_key", "M145")
        }
    return user

def require_admin(current_user: Dict[str, Any] = Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="دسترسی به این بخش منحصراً مخصوص مدیران پلتفرم زرین‌پال است"
        )
    return current_user
