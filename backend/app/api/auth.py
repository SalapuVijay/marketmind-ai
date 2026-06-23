from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from app.core.config import settings
from app.core.security import verify_password, get_password_hash, create_access_token
from app.db.mongodb import get_db
from app.models.schemas import UserRegister, UserLogin, Token, UserOut
import datetime

router = APIRouter()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/auth/login")

async def get_current_user(token: str = Depends(oauth2_scheme), db = Depends(get_db)) -> dict:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
        
    user = await db["users"].find_one({"_id": user_id})
    if user is None:
        raise credentials_exception
    return user

@router.post("/register", response_model=Token)
async def register(user_in: UserRegister, db = Depends(get_db)):
    # Check if email exists
    existing_user = await db["users"].find_one({"email": user_in.email})
    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="The user with this email already exists in the system.",
        )
        
    # Check if username exists
    existing_username = await db["users"].find_one({"username": user_in.username})
    if existing_username:
        raise HTTPException(
            status_code=400,
            detail="This username is already taken.",
        )
        
    hashed_password = get_password_hash(user_in.password)
    user_doc = {
        "username": user_in.username,
        "email": user_in.email,
        "hashed_password": hashed_password,
        "role": "user",
        "created_at": datetime.datetime.utcnow()
    }
    
    result = await db["users"].insert_one(user_doc)
    user_id = str(result.inserted_id)
    
    access_token = create_access_token(subject=user_id)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "username": user_in.username,
        "role": "user"
    }

@router.post("/login", response_model=Token)
async def login(credentials: UserLogin, db = Depends(get_db)):
    user = await db["users"].find_one({"email": credentials.email})
    if not user:
        raise HTTPException(
            status_code=400,
            detail="Incorrect email or password"
        )
    if not verify_password(credentials.password, user["hashed_password"]):
        raise HTTPException(
            status_code=400,
            detail="Incorrect email or password"
        )
        
    access_token = create_access_token(subject=str(user["_id"]))
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "username": user["username"],
        "role": user.get("role", "user")
    }

@router.get("/me", response_model=UserOut)
async def read_users_me(current_user: dict = Depends(get_current_user)):
    # Convert internal _id to string for pydantic
    current_user["_id"] = str(current_user["_id"])
    return current_user

@router.get("/debug/users")
async def debug_list_users(db = Depends(get_db)):
    """Debug endpoint to list all registered users currently in the database."""
    cursor = db["users"].find({})
    users = await cursor.to_list(length=100)
    for u in users:
        u["_id"] = str(u["_id"])
        u.pop("hashed_password", None) # Remove hashed passwords for security
    return users

