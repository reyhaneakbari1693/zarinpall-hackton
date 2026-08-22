import os
import hashlib
import hmac
import secrets
import jwt
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Optional, Dict, Any
from fastapi import HTTPException, status, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

def _load_or_create_secret() -> str:
    configured = os.getenv("JWT_SECRET_KEY", "").strip()
    if configured:
        return configured
    secret_path = Path(__file__).resolve().parents[2] / "data" / ".jwt_secret"
    secret_path.parent.mkdir(parents=True, exist_ok=True)
    if secret_path.exists():
        return secret_path.read_text(encoding="utf-8").strip()
    import secrets
    value = secrets.token_urlsafe(48)
    secret_path.write_text(value, encoding="utf-8")
    try:
        secret_path.chmod(0o600)
    except OSError:
        pass
    return value


SECRET_KEY = _load_or_create_secret()
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

security_bearer = HTTPBearer(auto_error=False)

def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    iterations = 310_000
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
    return f"pbkdf2_sha256${iterations}${salt.hex()}${digest.hex()}"

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        algorithm, rounds, salt_hex, digest_hex = hashed_password.split("$", 3)
        if algorithm != "pbkdf2_sha256":
            return False
        calculated = hashlib.pbkdf2_hmac(
            "sha256", plain_password.encode("utf-8"), bytes.fromhex(salt_hex), int(rounds)
        ).hex()
        return hmac.compare_digest(calculated, digest_hex)
    except (ValueError, TypeError):
        return False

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
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="برای دسترسی به این بخش ابتدا وارد حساب کاربری شوید",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = credentials.credentials
    payload = decode_access_token(token)
    username: str = payload.get("sub")
    if username is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="اطلاعات کاربری در توکن یافت نشد")
    
    user = USERS_DB.get(username)
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="حساب کاربری این توکن دیگر معتبر نیست")
    return user


def require_merchant(current_user: Dict[str, Any] = Depends(get_current_user)):
    if current_user.get("role") != "merchant" or not current_user.get("merchant_key"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="این بخش فقط برای پذیرندگان در دسترس است")
    return current_user

def require_admin(current_user: Dict[str, Any] = Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="دسترسی به این بخش منحصراً مخصوص مدیران پلتفرم زرین‌پال است"
        )
    return current_user
