from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File, Form
from fastapi.security import HTTPBearer
from fastapi.security.http import HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage
import shutil

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your_jwt_secret_key')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 48

# Create uploads directory
UPLOADS_DIR = ROOT_DIR / 'uploads'
UPLOADS_DIR.mkdir(exist_ok=True)

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Models
class Application(BaseModel):
    drive_id: str
    status: str = "pending"
    applied_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    password: str
    role: str = "student"  # student or admin
    tenth_marks: Optional[float] = None
    twelfth_marks: Optional[float] = None
    btech_cgpa: Optional[float] = None
    department: Optional[str] = None
    year: Optional[str] = None
    section: Optional[str] = None
    resume_url: Optional[str] = None
    applications: List[Application] = Field(default_factory=list)
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str = "student"
    tenth_marks: Optional[float] = None
    twelfth_marks: Optional[float] = None
    btech_cgpa: Optional[float] = None
    department: Optional[str] = None
    year: Optional[str] = None
    section: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    email: str
    role: str
    tenth_marks: Optional[float] = None
    twelfth_marks: Optional[float] = None
    btech_cgpa: Optional[float] = None
    department: Optional[str] = None
    year: Optional[str] = None
    section: Optional[str] = None
    resume_url: Optional[str] = None
    applications: List[Application] = Field(default_factory=list)

class AppliedStudent(BaseModel):
    student_id: str
    status: str = "pending"
    applied_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class Drive(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_name: str
    role: str
    package: str
    eligibility: str
    type: str  # on-campus or off-campus
    deadline: str
    applied_students: List[AppliedStudent] = Field(default_factory=list)
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class DriveCreate(BaseModel):
    company_name: str
    role: str
    package: str
    eligibility: str
    type: str
    deadline: str

class DriveUpdate(BaseModel):
    company_name: Optional[str] = None
    role: Optional[str] = None
    package: Optional[str] = None
    eligibility: Optional[str] = None
    type: Optional[str] = None
    deadline: Optional[str] = None

class ApplyDrive(BaseModel):
    drive_id: str

class ChatMessage(BaseModel):
    message: str
    session_id: Optional[str] = "default"

class ChatHistory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    session_id: str
    message: str
    response: str
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class EligibilityCheck(BaseModel):
    drive_id: str

class RoadmapRequest(BaseModel):
    company_name: str

class TokenData(BaseModel):
    user_id: str
    email: str
    role: str

# Helper functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> TokenData:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        email = payload.get("email")
        role = payload.get("role")
        if not user_id or not email:
            raise HTTPException(status_code=401, detail="Invalid token")
        return TokenData(user_id=user_id, email=email, role=role)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def admin_required(current_user: TokenData = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# Auth Routes
@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_dict = user_data.model_dump()
    user_dict['password'] = hash_password(user_data.password)
    user = User(**user_dict)
    
    doc = user.model_dump()
    await db.users.insert_one(doc)
    
    # Create token
    token = create_access_token({
        "user_id": user.id,
        "email": user.email,
        "role": user.role
    })
    
    return {
        "message": "User registered successfully",
        "token": token,
        "user": UserResponse(**{k: v for k, v in doc.items() if k != 'password'})
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({
        "user_id": user['id'],
        "email": user['email'],
        "role": user['role']
    })
    
    return {
        "message": "Login successful",
        "token": token,
        "user": UserResponse(**{k: v for k, v in user.items() if k != 'password'})
    }

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: TokenData = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user.user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserResponse(**{k: v for k, v in user.items() if k != 'password'})

# Resume Upload
@api_router.post("/upload/resume")
async def upload_resume(
    file: UploadFile = File(...),
    current_user: TokenData = Depends(get_current_user)
):
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")
    
    # Create unique filename
    file_ext = file.filename.split('.')[-1]
    unique_filename = f"{current_user.user_id}_{uuid.uuid4()}.{file_ext}"
    file_path = UPLOADS_DIR / unique_filename
    
    # Save file
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Update user
    resume_url = f"/uploads/{unique_filename}"
    await db.users.update_one(
        {"id": current_user.user_id},
        {"$set": {"resume_url": resume_url}}
    )
    
    return {"message": "Resume uploaded successfully", "resume_url": resume_url}

# Drive Routes
@api_router.post("/drives", response_model=Drive)
async def create_drive(
    drive_data: DriveCreate,
    current_user: TokenData = Depends(admin_required)
):
    drive = Drive(**drive_data.model_dump())
    doc = drive.model_dump()
    await db.drives.insert_one(doc)
    return drive

@api_router.get("/drives", response_model=List[Drive])
async def get_drives(current_user: TokenData = Depends(get_current_user)):
    drives = await db.drives.find({}, {"_id": 0}).to_list(1000)
    return drives

@api_router.get("/drives/{drive_id}", response_model=Drive)
async def get_drive(drive_id: str, current_user: TokenData = Depends(get_current_user)):
    drive = await db.drives.find_one({"id": drive_id}, {"_id": 0})
    if not drive:
        raise HTTPException(status_code=404, detail="Drive not found")
    return drive

@api_router.put("/drives/{drive_id}", response_model=Drive)
async def update_drive(
    drive_id: str,
    drive_data: DriveUpdate,
    current_user: TokenData = Depends(admin_required)
):
    update_data = {k: v for k, v in drive_data.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No data to update")
    
    result = await db.drives.update_one(
        {"id": drive_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Drive not found")
    
    drive = await db.drives.find_one({"id": drive_id}, {"_id": 0})
    return drive

@api_router.delete("/drives/{drive_id}")
async def delete_drive(
    drive_id: str,
    current_user: TokenData = Depends(admin_required)
):
    result = await db.drives.delete_one({"id": drive_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Drive not found")
    return {"message": "Drive deleted successfully"}

@api_router.post("/drives/apply")
async def apply_to_drive(
    apply_data: ApplyDrive,
    current_user: TokenData = Depends(get_current_user)
):
    # Check if drive exists
    drive = await db.drives.find_one({"id": apply_data.drive_id}, {"_id": 0})
    if not drive:
        raise HTTPException(status_code=404, detail="Drive not found")
    
    # Check if already applied
    user = await db.users.find_one({"id": current_user.user_id}, {"_id": 0})
    if any(app['drive_id'] == apply_data.drive_id for app in user.get('applications', [])):
        raise HTTPException(status_code=400, detail="Already applied to this drive")
    
    # Add to user's applications
    application = Application(drive_id=apply_data.drive_id)
    await db.users.update_one(
        {"id": current_user.user_id},
        {"$push": {"applications": application.model_dump()}}
    )
    
    # Add to drive's applied students
    applied_student = AppliedStudent(student_id=current_user.user_id)
    await db.drives.update_one(
        {"id": apply_data.drive_id},
        {"$push": {"applied_students": applied_student.model_dump()}}
    )
    
    return {"message": "Applied successfully"}

# Student Routes
@api_router.get("/students", response_model=List[UserResponse])
async def get_all_students(current_user: TokenData = Depends(admin_required)):
    users = await db.users.find({"role": "student"}, {"_id": 0}).to_list(1000)
    return [UserResponse(**{k: v for k, v in user.items() if k != 'password'}) for user in users]

# Analytics
@api_router.get("/analytics")
async def get_analytics(current_user: TokenData = Depends(admin_required)):
    total_drives = await db.drives.count_documents({})
    total_students = await db.users.count_documents({"role": "student"})
    
    # Count total applications
    users = await db.users.find({"role": "student"}, {"applications": 1, "_id": 0}).to_list(1000)
    total_applications = sum(len(user.get('applications', [])) for user in users)
    
    return {
        "total_drives": total_drives,
        "total_students": total_students,
        "total_applications": total_applications
    }

# AI Routes
@api_router.post("/ai/chat")
async def ai_chat(
    chat_data: ChatMessage,
    current_user: TokenData = Depends(get_current_user)
):
    try:
        # Initialize Gemini chat
        chat = LlmChat(
            api_key=os.environ.get('EMERGENT_LLM_KEY'),
            session_id=f"{current_user.user_id}_{chat_data.session_id}",
            system_message="You are a helpful AI assistant for a campus placement portal. Help students with placement-related queries, interview preparation, resume tips, and career guidance."
        ).with_model("gemini", "gemini-2.0-flash")
        
        user_message = UserMessage(text=chat_data.message)
        response = await chat.send_message(user_message)
        
        # Save chat history
        chat_history = ChatHistory(
            user_id=current_user.user_id,
            session_id=chat_data.session_id,
            message=chat_data.message,
            response=response
        )
        await db.chat_history.insert_one(chat_history.model_dump())
        
        return {"response": response}
    except Exception as e:
        logging.error(f"AI chat error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI chat failed: {str(e)}")

@api_router.post("/ai/eligibility")
async def check_eligibility(
    eligibility_data: EligibilityCheck,
    current_user: TokenData = Depends(get_current_user)
):
    try:
        # Get user details
        user = await db.users.find_one({"id": current_user.user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Get drive details
        drive = await db.drives.find_one({"id": eligibility_data.drive_id}, {"_id": 0})
        if not drive:
            raise HTTPException(status_code=404, detail="Drive not found")
        
        # Use AI to check eligibility
        chat = LlmChat(
            api_key=os.environ.get('EMERGENT_LLM_KEY'),
            session_id="eligibility_check",
            system_message="You are an AI assistant that analyzes student eligibility for placement drives. Be concise and clear."
        ).with_model("gemini", "gemini-2.0-flash")
        
        prompt = f"""Analyze if this student is eligible for the placement drive:
        
Student Details:
- 10th Marks: {user.get('tenth_marks', 'N/A')}%
- 12th Marks: {user.get('twelfth_marks', 'N/A')}%
- B.Tech CGPA: {user.get('btech_cgpa', 'N/A')}
- Department: {user.get('department', 'N/A')}
- Year: {user.get('year', 'N/A')}

Drive Details:
- Company: {drive['company_name']}
- Role: {drive['role']}
- Eligibility Criteria: {drive['eligibility']}

Provide a clear YES or NO answer with brief reasoning."""
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        return {"eligibility_result": response}
    except Exception as e:
        logging.error(f"Eligibility check error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Eligibility check failed: {str(e)}")

@api_router.post("/ai/roadmap")
async def generate_roadmap(
    roadmap_data: RoadmapRequest,
    current_user: TokenData = Depends(get_current_user)
):
    try:
        chat = LlmChat(
            api_key=os.environ.get('EMERGENT_LLM_KEY'),
            session_id="roadmap_generation",
            system_message="You are an AI career coach that creates detailed preparation roadmaps for company placements."
        ).with_model("gemini", "gemini-2.0-flash")
        
        prompt = f"""Create a comprehensive preparation roadmap for {roadmap_data.company_name} placement drive.
        
Include:
1. Technical topics to prepare
2. Study timeline (week-wise)
3. Practice resources
4. Interview tips specific to this company
5. Common questions asked

Be detailed and structured."""
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        return {"roadmap": response}
    except Exception as e:
        logging.error(f"Roadmap generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Roadmap generation failed: {str(e)}")

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()