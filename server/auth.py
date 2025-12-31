# from datetime import datetime, timedelta
# from typing import Optional
# from jose import JWTError, jwt

# from fastapi import Depends, HTTPException, status
# from fastapi.security import OAuth2PasswordBearer
# from models import TokenData
# from database import get_database
# import os
# import hashlib
# from dotenv import load_dotenv
# from passlib.context import CryptContext

# pwd_context = CryptContext(
#     schemes=["bcrypt"],
#     deprecated="auto"
# )


# load_dotenv()

# SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key-change-this-in-production")
# ALGORITHM = os.getenv("ALGORITHM", "HS256")
# ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))

# pwd_context = CryptContext(schemes=["argon2", "bcrypt"], deprecated="auto")
# oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")

# def verify_password(plain_password: str, hashed_password: str) -> bool:
#     """Verify a password against a hash"""
#     plain_password = plain_password[:72]  # bcrypt limit
#     return pwd_context.verify(plain_password, hashed_password)
#     # return pwd_context.verify(plain_password, hashed_password)

# def get_password_hash(password: str) -> str:
#     """Hash a password"""
#     return pwd_context.hash(password)

# def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
#     """Create a JWT access token"""
#     to_encode = data.copy()
#     if expires_delta:
#         expire = datetime.utcnow() + expires_delta
#     else:
#         expire = datetime.utcnow() + timedelta(minutes=15)
#     to_encode.update({"exp": expire})
#     encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
#     return encoded_jwt

# async def get_current_user(token: str = Depends(oauth2_scheme)):
#     """Get current user from JWT token"""
#     credentials_exception = HTTPException(
#         status_code=status.HTTP_401_UNAUTHORIZED,
#         detail="Could not validate credentials",
#         headers={"WWW-Authenticate": "Bearer"},
#     )
#     try:
#         payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
#         email: str = payload.get("sub")
#         if email is None:
#             raise credentials_exception
#         token_data = TokenData(email=email)
#     except JWTError:
#         raise credentials_exception

#     db = await get_database()
#     user = await db.users.find_one({"email": token_data.email})
#     if user is None:
#         raise credentials_exception
#     return user

# async def get_optional_user(token: Optional[str] = Depends(oauth2_scheme)):
#     """Get current user if token is provided, otherwise return None"""
#     if not token:
#         return None
#     try:
#         return await get_current_user(token)
#     except HTTPException:
#         return None
from datetime import datetime, timedelta
from typing import Optional

import os
from dotenv import load_dotenv

from jose import JWTError, jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from passlib.context import CryptContext

from models import TokenData
from database import get_database


# -------------------------------------------------
# ENV CONFIG
# -------------------------------------------------
load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY", "change-this-secret-key")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
)

# -------------------------------------------------
# PASSWORD HASHING CONFIG (bcrypt only)
# -------------------------------------------------
pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto"
)

# OAuth2 scheme
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")


# -------------------------------------------------
# PASSWORD HELPERS
# -------------------------------------------------
def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verify user password with bcrypt
    bcrypt supports max 72 bytes
    """
    plain_password = plain_password[:72]
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """
    Hash password using bcrypt
    """
    password = password[:72]
    return pwd_context.hash(password)


# -------------------------------------------------
# JWT TOKEN CREATION
# -------------------------------------------------
def create_access_token(
    data: dict,
    expires_delta: Optional[timedelta] = None
):
    to_encode = data.copy()

    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(
            minutes=ACCESS_TOKEN_EXPIRE_MINUTES
        )

    to_encode.update({"exp": expire})

    encoded_jwt = jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm=ALGORITHM
    )
    return encoded_jwt


# -------------------------------------------------
# CURRENT USER DEPENDENCY
# -------------------------------------------------
async def get_current_user(
    token: str = Depends(oauth2_scheme)
):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception

        token_data = TokenData(email=email)

    except JWTError:
        raise credentials_exception

    db = await get_database()
    user = await db.users.find_one(
        {"email": token_data.email}
    )

    if user is None:
        raise credentials_exception

    return user


# -------------------------------------------------
# OPTIONAL USER (FOR PUBLIC ROUTES)
# -------------------------------------------------
async def get_optional_user(
    token: Optional[str] = Depends(oauth2_scheme)
):
    if not token:
        return None

    try:
        return await get_current_user(token)
    except HTTPException:
        return None
