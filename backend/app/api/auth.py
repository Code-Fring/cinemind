from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.exc import IntegrityError
from ..core.database import get_prisma
from ..core.security import hash_password, verify_password, create_access_token, decode_token
from ..models.schemas import UserCreate, UserLogin, TokenResponse, UserResponse, ErrorResponse

router = APIRouter(prefix="/auth", tags=["auth"])
security = HTTPBearer()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> dict:
    payload = decode_token(credentials.credentials)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )
    return payload


async def get_current_user_id(user: dict = Depends(get_current_user)) -> str:
    return user.get("sub")


@router.post("/register", response_model=TokenResponse, responses={400: {"model": ErrorResponse}})
async def register(user_data: UserCreate):
    prisma = await get_prisma()
    try:
        user = await prisma.user.create(
            data={
                "email": user_data.email,
                "passwordHash": hash_password(user_data.password),
                "name": user_data.name,
            }
        )
    except Exception as e:
        if "unique constraint" in str(e).lower():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered",
            )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Registration failed",
        )

    token = create_access_token({"sub": user.id, "email": user.email})
    return TokenResponse(access_token=token, expires_in=7 * 24 * 3600)


@router.post("/login", response_model=TokenResponse, responses={401: {"model": ErrorResponse}})
async def login(credentials: UserLogin):
    prisma = await get_prisma()
    user = await prisma.user.find_unique(where={"email": credentials.email})
    if not user or not verify_password(credentials.password, user.passwordHash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    token = create_access_token({"sub": user.id, "email": user.email})
    return TokenResponse(access_token=token, expires_in=7 * 24 * 3600)


@router.get("/me", response_model=UserResponse)
async def get_me(user_id: str = Depends(get_current_user_id)):
    prisma = await get_prisma()
    user = await prisma.user.find_unique(where={"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        created_at=user.createdAt,
    )