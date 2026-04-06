from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File, Form as FastAPIForm
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
from enum import Enum
import shutil

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-here')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
JWT_ACCESS_TOKEN_EXPIRE_MINUTES = int(os.environ.get('JWT_ACCESS_TOKEN_EXPIRE_MINUTES', 10080))

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Security
security = HTTPBearer()

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# File upload directory
UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

# ==================== ENUMS ====================
class UserRole(str, Enum):
    ORGANIZER = "organizer"
    SEEKER = "seeker"

class FormType(str, Enum):
    INTERNSHIP = "internship"
    EVENT = "event"

class FormStatus(str, Enum):
    ACTIVE = "active"
    CLOSED = "closed"

class SubmissionStatus(str, Enum):
    SUBMITTED = "submitted"
    REVIEWED = "reviewed"

# ==================== PYDANTIC MODELS ====================

# User Models
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: UserRole
    phone: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(UserBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserInDB(User):
    password_hash: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: User

# Form Models
class FormField(BaseModel):
    name: str
    label: str
    field_type: str  # text, email, phone, textarea, file, dropdown, checkbox
    required: bool
    options: Optional[List[str]] = None  # For dropdown

class FormBase(BaseModel):
    title: str
    description: str
    form_type: FormType
    deadline: Optional[datetime] = None

class FormCreate(FormBase):
    pass

class Form(FormBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    organizer_id: str
    organizer_name: str = ""
    organizer_email: str = ""
    status: FormStatus = FormStatus.ACTIVE
    fields: List[FormField] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    submission_count: int = 0

class FormUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    deadline: Optional[datetime] = None
    status: Optional[FormStatus] = None

# Submission Models
class SubmissionResponse(BaseModel):
    field_name: str
    value: str

class SubmissionBase(BaseModel):
    form_id: str
    responses: List[SubmissionResponse]

class SubmissionCreate(SubmissionBase):
    pass

class Submission(SubmissionBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    seeker_id: str
    seeker_name: str = ""
    seeker_email: str = ""
    files: List[str] = []
    submitted_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    status: SubmissionStatus = SubmissionStatus.SUBMITTED
    form_title: str = ""

# Notification Models
class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    form_id: str
    submission_id: str
    message: str
    read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Dashboard Stats
class OrganizerStats(BaseModel):
    total_forms: int
    active_forms: int
    closed_forms: int
    total_submissions: int

class SeekerStats(BaseModel):
    available_forms: int
    submitted_forms: int
    upcoming_deadlines: int

# ==================== UTILITY FUNCTIONS ====================

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=JWT_ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token has expired")
    except jwt.JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> UserInDB:
    token = credentials.credentials
    payload = decode_access_token(token)
    user_id = payload.get("sub")
    
    if user_id is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid authentication credentials")
    
    user_doc = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user_doc is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    
    # Convert ISO string timestamps back to datetime if needed
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    if isinstance(user_doc.get('updated_at'), str):
        user_doc['updated_at'] = datetime.fromisoformat(user_doc['updated_at'])
    
    return UserInDB(**user_doc)

def get_predefined_fields(form_type: FormType) -> List[FormField]:
    """Get predefined fields based on form type"""
    if form_type == FormType.INTERNSHIP:
        return [
            FormField(name="full_name", label="Full Name", field_type="text", required=True),
            FormField(name="email", label="Email", field_type="email", required=True),
            FormField(name="phone", label="Phone Number", field_type="phone", required=True),
            FormField(name="college", label="College/University", field_type="text", required=True),
            FormField(name="year", label="Year of Study", field_type="dropdown", required=True, 
                     options=["1st Year", "2nd Year", "3rd Year", "4th Year", "Graduate"]),
            FormField(name="resume", label="Resume", field_type="file", required=True),
            FormField(name="skills", label="Skills", field_type="textarea", required=True),
            FormField(name="why_interested", label="Why are you interested?", field_type="textarea", required=True),
            FormField(name="experience", label="Previous Experience", field_type="textarea", required=False),
        ]
    elif form_type == FormType.EVENT:
        return [
            FormField(name="full_name", label="Full Name", field_type="text", required=True),
            FormField(name="email", label="Email", field_type="email", required=True),
            FormField(name="phone", label="Phone Number", field_type="phone", required=True),
            FormField(name="college", label="College/University", field_type="text", required=True),
            FormField(name="year", label="Year of Study", field_type="dropdown", required=True,
                     options=["1st Year", "2nd Year", "3rd Year", "4th Year", "Graduate"]),
            FormField(name="why_participate", label="Why do you want to participate?", field_type="textarea", required=True),
            FormField(name="previous_events", label="Previous Event Experience", field_type="textarea", required=False),
            FormField(name="need_certificate", label="Do you need a certificate?", field_type="checkbox", required=False),
        ]
    return []

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    """Register a new user (organizer or seeker)"""
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")
    
    # Create user
    user_dict = user_data.model_dump(exclude={"password"})
    user_in_db = UserInDB(**user_dict, password_hash=hash_password(user_data.password))
    
    # Save to database
    doc = user_in_db.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    
    await db.users.insert_one(doc)
    
    # Create access token
    access_token = create_access_token(data={"sub": user_in_db.id, "role": user_in_db.role})
    
    # Return user without password_hash
    user_response = User(**user_in_db.model_dump(exclude={"password_hash"}))
    
    return TokenResponse(access_token=access_token, token_type="bearer", user=user_response)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    """Login user"""
    user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    
    # Convert ISO strings back to datetime
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    if isinstance(user_doc.get('updated_at'), str):
        user_doc['updated_at'] = datetime.fromisoformat(user_doc['updated_at'])
    
    user_in_db = UserInDB(**user_doc)
    
    # Verify password
    if not verify_password(credentials.password, user_in_db.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    
    # Create access token
    access_token = create_access_token(data={"sub": user_in_db.id, "role": user_in_db.role})
    
    # Return user without password_hash
    user_response = User(**user_in_db.model_dump(exclude={"password_hash"}))
    
    return TokenResponse(access_token=access_token, token_type="bearer", user=user_response)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: UserInDB = Depends(get_current_user)):
    """Get current user details"""
    return User(**current_user.model_dump(exclude={"password_hash"}))

# ==================== FORM ROUTES ====================

@api_router.post("/forms", response_model=Form)
async def create_form(form_data: FormCreate, current_user: UserInDB = Depends(get_current_user)):
    """Create a new form (Organizer only)"""
    if current_user.role != UserRole.ORGANIZER:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only organizers can create forms")
    
    # Create form with predefined fields
    form_dict = form_data.model_dump()
    form = Form(
        **form_dict,
        organizer_id=current_user.id,
        organizer_name=current_user.full_name,
        organizer_email=current_user.email,
        fields=get_predefined_fields(form_data.form_type)
    )
    
    # Save to database
    doc = form.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    if doc['deadline']:
        doc['deadline'] = doc['deadline'].isoformat()
    
    await db.forms.insert_one(doc)
    
    return form

@api_router.get("/forms", response_model=List[Form])
async def get_all_forms(current_user: UserInDB = Depends(get_current_user)):
    """Get all active forms (Seeker side - public view)"""
    # Only show active forms to seekers
    forms = await db.forms.find({"status": FormStatus.ACTIVE}, {"_id": 0}).to_list(1000)
    
    # Convert ISO strings back to datetime
    for form in forms:
        if isinstance(form.get('created_at'), str):
            form['created_at'] = datetime.fromisoformat(form['created_at'])
        if isinstance(form.get('updated_at'), str):
            form['updated_at'] = datetime.fromisoformat(form['updated_at'])
        if form.get('deadline') and isinstance(form['deadline'], str):
            form['deadline'] = datetime.fromisoformat(form['deadline'])
    
    return forms

@api_router.get("/forms/my-forms", response_model=List[Form])
async def get_my_forms(current_user: UserInDB = Depends(get_current_user)):
    """Get organizer's own forms"""
    if current_user.role != UserRole.ORGANIZER:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only organizers can access this")
    
    forms = await db.forms.find({"organizer_id": current_user.id}, {"_id": 0}).to_list(1000)
    
    # Convert ISO strings and add submission counts
    for form in forms:
        if isinstance(form.get('created_at'), str):
            form['created_at'] = datetime.fromisoformat(form['created_at'])
        if isinstance(form.get('updated_at'), str):
            form['updated_at'] = datetime.fromisoformat(form['updated_at'])
        if form.get('deadline') and isinstance(form['deadline'], str):
            form['deadline'] = datetime.fromisoformat(form['deadline'])
        
        # Get submission count
        submission_count = await db.submissions.count_documents({"form_id": form['id']})
        form['submission_count'] = submission_count
    
    return forms

@api_router.get("/forms/{form_id}", response_model=Form)
async def get_form(form_id: str, current_user: UserInDB = Depends(get_current_user)):
    """Get single form details"""
    form = await db.forms.find_one({"id": form_id}, {"_id": 0})
    if not form:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Form not found")
    
    # Convert ISO strings
    if isinstance(form.get('created_at'), str):
        form['created_at'] = datetime.fromisoformat(form['created_at'])
    if isinstance(form.get('updated_at'), str):
        form['updated_at'] = datetime.fromisoformat(form['updated_at'])
    if form.get('deadline') and isinstance(form['deadline'], str):
        form['deadline'] = datetime.fromisoformat(form['deadline'])
    
    # Get submission count
    submission_count = await db.submissions.count_documents({"form_id": form_id})
    form['submission_count'] = submission_count
    
    return Form(**form)

@api_router.put("/forms/{form_id}", response_model=Form)
async def update_form(form_id: str, form_update: FormUpdate, current_user: UserInDB = Depends(get_current_user)):
    """Update form (Organizer only)"""
    if current_user.role != UserRole.ORGANIZER:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only organizers can update forms")
    
    # Check if form exists and belongs to organizer
    form = await db.forms.find_one({"id": form_id, "organizer_id": current_user.id})
    if not form:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Form not found or access denied")
    
    # Update fields
    update_data = form_update.model_dump(exclude_unset=True)
    if update_data:
        update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
        if 'deadline' in update_data and update_data['deadline']:
            update_data['deadline'] = update_data['deadline'].isoformat()
        
        await db.forms.update_one({"id": form_id}, {"$set": update_data})
    
    # Get updated form
    updated_form = await db.forms.find_one({"id": form_id}, {"_id": 0})
    
    # Convert ISO strings
    if isinstance(updated_form.get('created_at'), str):
        updated_form['created_at'] = datetime.fromisoformat(updated_form['created_at'])
    if isinstance(updated_form.get('updated_at'), str):
        updated_form['updated_at'] = datetime.fromisoformat(updated_form['updated_at'])
    if updated_form.get('deadline') and isinstance(updated_form['deadline'], str):
        updated_form['deadline'] = datetime.fromisoformat(updated_form['deadline'])
    
    return Form(**updated_form)

@api_router.delete("/forms/{form_id}")
async def delete_form(form_id: str, current_user: UserInDB = Depends(get_current_user)):
    """Delete form (Organizer only)"""
    if current_user.role != UserRole.ORGANIZER:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only organizers can delete forms")
    
    # Check if form exists and belongs to organizer
    form = await db.forms.find_one({"id": form_id, "organizer_id": current_user.id})
    if not form:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Form not found or access denied")
    
    # Delete form
    await db.forms.delete_one({"id": form_id})
    
    # Delete associated submissions
    await db.submissions.delete_many({"form_id": form_id})
    
    # Delete associated notifications
    await db.notifications.delete_many({"form_id": form_id})
    
    return {"message": "Form deleted successfully"}

# ==================== SUBMISSION ROUTES ====================

@api_router.post("/submissions/upload")
async def upload_file(file: UploadFile = File(...), current_user: UserInDB = Depends(get_current_user)):
    """Upload a file"""
    if not file:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No file provided")
    
    # Generate unique filename
    file_extension = Path(file.filename).suffix
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = UPLOAD_DIR / unique_filename
    
    # Save file
    with file_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    return {"filename": unique_filename, "original_filename": file.filename}

@api_router.post("/submissions", response_model=Submission)
async def submit_form(submission_data: SubmissionCreate, current_user: UserInDB = Depends(get_current_user)):
    """Submit a form (Seeker only)"""
    if current_user.role != UserRole.SEEKER:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only seekers can submit forms")
    
    # Check if form exists and is active
    form = await db.forms.find_one({"id": submission_data.form_id})
    if not form:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Form not found")
    
    if form['status'] != FormStatus.ACTIVE:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Form is closed for submissions")
    
    # Check deadline
    if form.get('deadline'):
        deadline = form['deadline']
        if isinstance(deadline, str):
            deadline = datetime.fromisoformat(deadline)
        if datetime.now(timezone.utc) > deadline:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Form submission deadline has passed")
    
    # Check if already submitted
    existing_submission = await db.submissions.find_one({
        "form_id": submission_data.form_id,
        "seeker_id": current_user.id
    })
    if existing_submission:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You have already submitted this form")
    
    # Create submission
    submission_dict = submission_data.model_dump()
    submission = Submission(
        **submission_dict,
        seeker_id=current_user.id,
        seeker_name=current_user.full_name,
        seeker_email=current_user.email,
        form_title=form['title']
    )
    
    # Extract file fields from responses
    files = []
    for response in submission.responses:
        if response.field_name == "resume" or "file" in response.field_name.lower():
            if response.value:
                files.append(response.value)
    
    submission.files = files
    
    # Save to database
    doc = submission.model_dump()
    doc['submitted_at'] = doc['submitted_at'].isoformat()
    
    await db.submissions.insert_one(doc)
    
    # Create notification for organizer
    notification = Notification(
        user_id=form['organizer_id'],
        form_id=submission_data.form_id,
        submission_id=submission.id,
        message=f"New submission received for '{form['title']}' from {current_user.full_name}"
    )
    
    notif_doc = notification.model_dump()
    notif_doc['created_at'] = notif_doc['created_at'].isoformat()
    
    await db.notifications.insert_one(notif_doc)
    
    return submission

@api_router.get("/submissions/my-submissions", response_model=List[Submission])
async def get_my_submissions(current_user: UserInDB = Depends(get_current_user)):
    """Get seeker's submissions"""
    if current_user.role != UserRole.SEEKER:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only seekers can access this")
    
    submissions = await db.submissions.find({"seeker_id": current_user.id}, {"_id": 0}).to_list(1000)
    
    # Convert ISO strings
    for submission in submissions:
        if isinstance(submission.get('submitted_at'), str):
            submission['submitted_at'] = datetime.fromisoformat(submission['submitted_at'])
    
    return submissions

@api_router.get("/forms/{form_id}/submissions", response_model=List[Submission])
async def get_form_submissions(form_id: str, current_user: UserInDB = Depends(get_current_user)):
    """Get all submissions for a form (Organizer only)"""
    if current_user.role != UserRole.ORGANIZER:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only organizers can access submissions")
    
    # Check if form belongs to organizer
    form = await db.forms.find_one({"id": form_id, "organizer_id": current_user.id})
    if not form:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Form not found or access denied")
    
    submissions = await db.submissions.find({"form_id": form_id}, {"_id": 0}).to_list(1000)
    
    # Convert ISO strings
    for submission in submissions:
        if isinstance(submission.get('submitted_at'), str):
            submission['submitted_at'] = datetime.fromisoformat(submission['submitted_at'])
    
    return submissions

# ==================== NOTIFICATION ROUTES ====================

@api_router.get("/notifications", response_model=List[Notification])
async def get_notifications(current_user: UserInDB = Depends(get_current_user)):
    """Get user notifications"""
    notifications = await db.notifications.find(
        {"user_id": current_user.id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    # Convert ISO strings
    for notification in notifications:
        if isinstance(notification.get('created_at'), str):
            notification['created_at'] = datetime.fromisoformat(notification['created_at'])
    
    return notifications

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: UserInDB = Depends(get_current_user)):
    """Mark notification as read"""
    notification = await db.notifications.find_one({"id": notification_id, "user_id": current_user.id})
    if not notification:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")
    
    await db.notifications.update_one({"id": notification_id}, {"$set": {"read": True}})
    
    return {"message": "Notification marked as read"}

@api_router.get("/notifications/unread-count")
async def get_unread_count(current_user: UserInDB = Depends(get_current_user)):
    """Get unread notification count"""
    count = await db.notifications.count_documents({"user_id": current_user.id, "read": False})
    return {"unread_count": count}

# ==================== DASHBOARD STATS ====================

@api_router.get("/dashboard/organizer-stats", response_model=OrganizerStats)
async def get_organizer_stats(current_user: UserInDB = Depends(get_current_user)):
    """Get organizer dashboard statistics"""
    if current_user.role != UserRole.ORGANIZER:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only organizers can access this")
    
    total_forms = await db.forms.count_documents({"organizer_id": current_user.id})
    active_forms = await db.forms.count_documents({"organizer_id": current_user.id, "status": FormStatus.ACTIVE})
    closed_forms = await db.forms.count_documents({"organizer_id": current_user.id, "status": FormStatus.CLOSED})
    
    # Get total submissions across all forms
    forms = await db.forms.find({"organizer_id": current_user.id}, {"id": 1}).to_list(1000)
    form_ids = [form['id'] for form in forms]
    total_submissions = await db.submissions.count_documents({"form_id": {"$in": form_ids}})
    
    return OrganizerStats(
        total_forms=total_forms,
        active_forms=active_forms,
        closed_forms=closed_forms,
        total_submissions=total_submissions
    )

@api_router.get("/dashboard/seeker-stats", response_model=SeekerStats)
async def get_seeker_stats(current_user: UserInDB = Depends(get_current_user)):
    """Get seeker dashboard statistics"""
    if current_user.role != UserRole.SEEKER:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only seekers can access this")
    
    available_forms = await db.forms.count_documents({"status": FormStatus.ACTIVE})
    submitted_forms = await db.submissions.count_documents({"seeker_id": current_user.id})
    
    # Count upcoming deadlines (forms with deadline in next 7 days)
    now = datetime.now(timezone.utc)
    seven_days_later = now + timedelta(days=7)
    
    forms_with_deadlines = await db.forms.find(
        {"status": FormStatus.ACTIVE, "deadline": {"$exists": True, "$ne": None}},
        {"_id": 0, "id": 1, "deadline": 1}
    ).to_list(1000)
    
    upcoming_deadlines = 0
    for form in forms_with_deadlines:
        deadline = form.get('deadline')
        if deadline:
            if isinstance(deadline, str):
                deadline = datetime.fromisoformat(deadline)
            if now <= deadline <= seven_days_later:
                # Check if not already submitted
                submitted = await db.submissions.find_one({"form_id": form['id'], "seeker_id": current_user.id})
                if not submitted:
                    upcoming_deadlines += 1
    
    return SeekerStats(
        available_forms=available_forms,
        submitted_forms=submitted_forms,
        upcoming_deadlines=upcoming_deadlines
    )

# ==================== ROOT ROUTE ====================

@api_router.get("/")
async def root():
    return {"message": "NeatPulse API - Connecting Organizers and Seekers", "version": "1.0.0"}

# Include the router in the main app
app.include_router(api_router)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

logger.info("NeatPulse Backend Started Successfully! 🚀")
