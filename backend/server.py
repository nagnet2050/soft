from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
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
import jwt
import bcrypt
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'shifaflow-secret-key-2024')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Security
security = HTTPBearer()

app = FastAPI(title="ShifaFlow - Clinic Management System")
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class UserRole:
    ADMIN = "admin"
    DOCTOR = "doctor"
    RECEPTIONIST = "receptionist"
    ACCOUNTANT = "accountant"

class UserBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: str = UserRole.RECEPTIONIST
    phone: Optional[str] = None
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str = UserRole.RECEPTIONIST
    phone: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str
    phone: Optional[str] = None
    is_active: bool

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# Patient Models
class PatientBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    phone: str
    age: int
    gender: str
    address: Optional[str] = None
    medical_history: Optional[str] = None
    allergies: Optional[str] = None
    blood_type: Optional[str] = None
    emergency_contact: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PatientCreate(BaseModel):
    name: str
    phone: str
    age: int
    gender: str
    address: Optional[str] = None
    medical_history: Optional[str] = None
    allergies: Optional[str] = None
    blood_type: Optional[str] = None
    emergency_contact: Optional[str] = None

class PatientUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    address: Optional[str] = None
    medical_history: Optional[str] = None
    allergies: Optional[str] = None
    blood_type: Optional[str] = None
    emergency_contact: Optional[str] = None

# Doctor Models
class DoctorBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: Optional[str] = None
    name: str
    specialization: str
    phone: str
    email: Optional[str] = None
    license_number: Optional[str] = None
    profit_share: float = 0.0
    consultation_fee: float = 0.0
    working_days: List[str] = []
    working_hours_start: str = "09:00"
    working_hours_end: str = "17:00"
    is_active: bool = True
    photo: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DoctorCreate(BaseModel):
    name: str
    specialization: str
    phone: str
    email: Optional[str] = None
    license_number: Optional[str] = None
    profit_share: float = 0.0
    consultation_fee: float = 0.0
    working_days: List[str] = []
    working_hours_start: str = "09:00"
    working_hours_end: str = "17:00"
    photo: Optional[str] = None

class DoctorUpdate(BaseModel):
    name: Optional[str] = None
    specialization: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    license_number: Optional[str] = None
    profit_share: Optional[float] = None
    consultation_fee: Optional[float] = None
    working_days: Optional[List[str]] = None
    working_hours_start: Optional[str] = None
    working_hours_end: Optional[str] = None
    is_active: Optional[bool] = None
    photo: Optional[str] = None

# Clinic Settings Models
class ClinicSettings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = "clinic_settings"
    name: str = "ShifaFlow Clinic"
    name_ar: str = "عيادة شفاء فلو"
    logo: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    prescription_header: Optional[str] = None
    prescription_footer: Optional[str] = None
    currency: str = "EGP"
    currency_symbol: str = "ج.م"
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ClinicSettingsUpdate(BaseModel):
    name: Optional[str] = None
    name_ar: Optional[str] = None
    logo: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    prescription_header: Optional[str] = None
    prescription_footer: Optional[str] = None

# User Permissions Model
class UserPermissions(BaseModel):
    can_manage_patients: bool = True
    can_manage_doctors: bool = False
    can_manage_appointments: bool = True
    can_manage_prescriptions: bool = False
    can_manage_inventory: bool = False
    can_manage_finance: bool = False
    can_use_ai: bool = False
    can_manage_users: bool = False
    can_view_reports: bool = False

# Appointment Models
class AppointmentStatus:
    SCHEDULED = "scheduled"
    CONFIRMED = "confirmed"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    NO_SHOW = "no_show"

class AppointmentBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    patient_id: str
    doctor_id: str
    patient_name: Optional[str] = None
    doctor_name: Optional[str] = None
    appointment_date: str
    appointment_time: str
    duration_minutes: int = 30
    status: str = AppointmentStatus.SCHEDULED
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AppointmentCreate(BaseModel):
    patient_id: str
    doctor_id: str
    appointment_date: str
    appointment_time: str
    duration_minutes: int = 30
    notes: Optional[str] = None

class AppointmentUpdate(BaseModel):
    appointment_date: Optional[str] = None
    appointment_time: Optional[str] = None
    duration_minutes: Optional[int] = None
    status: Optional[str] = None
    notes: Optional[str] = None

# Prescription Models
class PrescriptionMedicine(BaseModel):
    medicine_name: str
    dosage: str
    frequency: str
    duration: str
    instructions: Optional[str] = None

class PrescriptionBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    patient_id: str
    doctor_id: str
    patient_name: Optional[str] = None
    doctor_name: Optional[str] = None
    diagnosis: str
    medicines: List[PrescriptionMedicine] = []
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PrescriptionCreate(BaseModel):
    patient_id: str
    doctor_id: str
    diagnosis: str
    medicines: List[PrescriptionMedicine] = []
    notes: Optional[str] = None

# Inventory Models
class InventoryBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category: str
    quantity: int
    unit: str
    min_quantity: int = 10
    price: float
    expiry_date: Optional[str] = None
    supplier: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class InventoryCreate(BaseModel):
    name: str
    category: str
    quantity: int
    unit: str
    min_quantity: int = 10
    price: float
    expiry_date: Optional[str] = None
    supplier: Optional[str] = None

class InventoryUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    quantity: Optional[int] = None
    unit: Optional[str] = None
    min_quantity: Optional[int] = None
    price: Optional[float] = None
    expiry_date: Optional[str] = None
    supplier: Optional[str] = None

# Invoice Models
class InvoiceItem(BaseModel):
    description: str
    quantity: int = 1
    unit_price: float
    total: float

class InvoiceBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    patient_id: str
    patient_name: Optional[str] = None
    items: List[InvoiceItem] = []
    subtotal: float
    tax: float = 0.0
    discount: float = 0.0
    total: float
    status: str = "pending"
    payment_method: Optional[str] = None
    paid_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class InvoiceCreate(BaseModel):
    patient_id: str
    items: List[InvoiceItem]
    tax: float = 0.0
    discount: float = 0.0
    payment_method: Optional[str] = None

class InvoiceUpdate(BaseModel):
    status: Optional[str] = None
    payment_method: Optional[str] = None

# Visit Models
class VisitBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    patient_id: str
    doctor_id: str
    patient_name: Optional[str] = None
    doctor_name: Optional[str] = None
    visit_date: str
    chief_complaint: str
    diagnosis: Optional[str] = None
    treatment: Optional[str] = None
    vitals: Optional[dict] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class VisitCreate(BaseModel):
    patient_id: str
    doctor_id: str
    visit_date: str
    chief_complaint: str
    diagnosis: Optional[str] = None
    treatment: Optional[str] = None
    vitals: Optional[dict] = None
    notes: Optional[str] = None

# AI Chat Models
class ChatMessage(BaseModel):
    role: str
    content: str

class AIAssistantRequest(BaseModel):
    message: str
    patient_id: Optional[str] = None
    context: Optional[str] = None

class AIAssistantResponse(BaseModel):
    response: str
    suggestions: Optional[List[str]] = None

# Medical File Models
class MedicalFileBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    patient_id: str
    file_name: str
    file_type: str
    file_size: int
    file_data: str
    description: Optional[str] = None
    uploaded_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ==================== AUTH HELPERS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(user_id: str, role: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    payload = {"sub": user_id, "role": role, "exp": expire}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def require_roles(*roles):
    async def role_checker(current_user: dict = Depends(get_current_user)):
        if current_user["role"] not in roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return current_user
    return role_checker

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user: UserCreate):
    existing = await db.users.find_one({"email": user.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_dict = user.model_dump()
    password = user_dict.pop("password")
    user_obj = UserBase(**user_dict)
    
    doc = user_obj.model_dump()
    doc["password_hash"] = hash_password(password)
    doc["created_at"] = doc["created_at"].isoformat()
    
    await db.users.insert_one(doc)
    
    token = create_access_token(user_obj.id, user_obj.role)
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user_obj.id,
            email=user_obj.email,
            name=user_obj.name,
            role=user_obj.role,
            phone=user_obj.phone,
            is_active=user_obj.is_active
        )
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not user.get("is_active", True):
        raise HTTPException(status_code=401, detail="Account is disabled")
    
    token = create_access_token(user["id"], user["role"])
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user["id"],
            email=user["email"],
            name=user["name"],
            role=user["role"],
            phone=user.get("phone"),
            is_active=user.get("is_active", True)
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(**current_user)

# ==================== USERS ROUTES ====================

@api_router.get("/users", response_model=List[UserResponse])
async def get_users(current_user: dict = Depends(require_roles(UserRole.ADMIN))):
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return users

@api_router.put("/users/{user_id}/status")
async def toggle_user_status(user_id: str, current_user: dict = Depends(require_roles(UserRole.ADMIN))):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    new_status = not user.get("is_active", True)
    await db.users.update_one({"id": user_id}, {"$set": {"is_active": new_status}})
    return {"message": "User status updated", "is_active": new_status}

# ==================== PATIENTS ROUTES ====================

@api_router.get("/patients", response_model=List[PatientBase])
async def get_patients(current_user: dict = Depends(get_current_user)):
    patients = await db.patients.find({}, {"_id": 0}).to_list(1000)
    for p in patients:
        if isinstance(p.get('created_at'), str):
            p['created_at'] = datetime.fromisoformat(p['created_at'])
        if isinstance(p.get('updated_at'), str):
            p['updated_at'] = datetime.fromisoformat(p['updated_at'])
    return patients

@api_router.get("/patients/{patient_id}", response_model=PatientBase)
async def get_patient(patient_id: str, current_user: dict = Depends(get_current_user)):
    patient = await db.patients.find_one({"id": patient_id}, {"_id": 0})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    if isinstance(patient.get('created_at'), str):
        patient['created_at'] = datetime.fromisoformat(patient['created_at'])
    if isinstance(patient.get('updated_at'), str):
        patient['updated_at'] = datetime.fromisoformat(patient['updated_at'])
    return patient

@api_router.post("/patients", response_model=PatientBase)
async def create_patient(patient: PatientCreate, current_user: dict = Depends(get_current_user)):
    patient_obj = PatientBase(**patient.model_dump())
    doc = patient_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.patients.insert_one(doc)
    return patient_obj

@api_router.put("/patients/{patient_id}", response_model=PatientBase)
async def update_patient(patient_id: str, patient: PatientUpdate, current_user: dict = Depends(get_current_user)):
    existing = await db.patients.find_one({"id": patient_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    update_data = {k: v for k, v in patient.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.patients.update_one({"id": patient_id}, {"$set": update_data})
    updated = await db.patients.find_one({"id": patient_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    if isinstance(updated.get('updated_at'), str):
        updated['updated_at'] = datetime.fromisoformat(updated['updated_at'])
    return updated

@api_router.delete("/patients/{patient_id}")
async def delete_patient(patient_id: str, current_user: dict = Depends(require_roles(UserRole.ADMIN, UserRole.RECEPTIONIST))):
    result = await db.patients.delete_one({"id": patient_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Patient not found")
    return {"message": "Patient deleted successfully"}

# ==================== DOCTORS ROUTES ====================

@api_router.get("/doctors", response_model=List[DoctorBase])
async def get_doctors(current_user: dict = Depends(get_current_user)):
    doctors = await db.doctors.find({}, {"_id": 0}).to_list(1000)
    for d in doctors:
        if isinstance(d.get('created_at'), str):
            d['created_at'] = datetime.fromisoformat(d['created_at'])
    return doctors

@api_router.get("/doctors/{doctor_id}", response_model=DoctorBase)
async def get_doctor(doctor_id: str, current_user: dict = Depends(get_current_user)):
    doctor = await db.doctors.find_one({"id": doctor_id}, {"_id": 0})
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    if isinstance(doctor.get('created_at'), str):
        doctor['created_at'] = datetime.fromisoformat(doctor['created_at'])
    return doctor

@api_router.post("/doctors", response_model=DoctorBase)
async def create_doctor(doctor: DoctorCreate, current_user: dict = Depends(require_roles(UserRole.ADMIN))):
    doctor_obj = DoctorBase(**doctor.model_dump())
    doc = doctor_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.doctors.insert_one(doc)
    return doctor_obj

@api_router.put("/doctors/{doctor_id}", response_model=DoctorBase)
async def update_doctor(doctor_id: str, doctor: DoctorUpdate, current_user: dict = Depends(require_roles(UserRole.ADMIN))):
    existing = await db.doctors.find_one({"id": doctor_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    update_data = {k: v for k, v in doctor.model_dump().items() if v is not None}
    await db.doctors.update_one({"id": doctor_id}, {"$set": update_data})
    updated = await db.doctors.find_one({"id": doctor_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return updated

@api_router.delete("/doctors/{doctor_id}")
async def delete_doctor(doctor_id: str, current_user: dict = Depends(require_roles(UserRole.ADMIN))):
    result = await db.doctors.delete_one({"id": doctor_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return {"message": "Doctor deleted successfully"}

# ==================== APPOINTMENTS ROUTES ====================

@api_router.get("/appointments", response_model=List[AppointmentBase])
async def get_appointments(
    date: Optional[str] = None,
    doctor_id: Optional[str] = None,
    patient_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if date:
        query["appointment_date"] = date
    if doctor_id:
        query["doctor_id"] = doctor_id
    if patient_id:
        query["patient_id"] = patient_id
    
    appointments = await db.appointments.find(query, {"_id": 0}).to_list(1000)
    for a in appointments:
        if isinstance(a.get('created_at'), str):
            a['created_at'] = datetime.fromisoformat(a['created_at'])
    return appointments

@api_router.post("/appointments", response_model=AppointmentBase)
async def create_appointment(appointment: AppointmentCreate, current_user: dict = Depends(get_current_user)):
    # Check for conflicts
    existing = await db.appointments.find_one({
        "doctor_id": appointment.doctor_id,
        "appointment_date": appointment.appointment_date,
        "appointment_time": appointment.appointment_time,
        "status": {"$nin": [AppointmentStatus.CANCELLED]}
    })
    if existing:
        raise HTTPException(status_code=400, detail="Time slot already booked")
    
    # Get patient and doctor names
    patient = await db.patients.find_one({"id": appointment.patient_id}, {"_id": 0})
    doctor = await db.doctors.find_one({"id": appointment.doctor_id}, {"_id": 0})
    
    appointment_obj = AppointmentBase(
        **appointment.model_dump(),
        patient_name=patient.get("name") if patient else None,
        doctor_name=doctor.get("name") if doctor else None
    )
    doc = appointment_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.appointments.insert_one(doc)
    return appointment_obj

@api_router.put("/appointments/{appointment_id}", response_model=AppointmentBase)
async def update_appointment(appointment_id: str, appointment: AppointmentUpdate, current_user: dict = Depends(get_current_user)):
    existing = await db.appointments.find_one({"id": appointment_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    update_data = {k: v for k, v in appointment.model_dump().items() if v is not None}
    await db.appointments.update_one({"id": appointment_id}, {"$set": update_data})
    updated = await db.appointments.find_one({"id": appointment_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return updated

@api_router.delete("/appointments/{appointment_id}")
async def delete_appointment(appointment_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.appointments.delete_one({"id": appointment_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return {"message": "Appointment deleted successfully"}

# ==================== PRESCRIPTIONS ROUTES ====================

@api_router.get("/prescriptions", response_model=List[PrescriptionBase])
async def get_prescriptions(patient_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if patient_id:
        query["patient_id"] = patient_id
    
    prescriptions = await db.prescriptions.find(query, {"_id": 0}).to_list(1000)
    for p in prescriptions:
        if isinstance(p.get('created_at'), str):
            p['created_at'] = datetime.fromisoformat(p['created_at'])
    return prescriptions

@api_router.get("/prescriptions/{prescription_id}", response_model=PrescriptionBase)
async def get_prescription(prescription_id: str, current_user: dict = Depends(get_current_user)):
    prescription = await db.prescriptions.find_one({"id": prescription_id}, {"_id": 0})
    if not prescription:
        raise HTTPException(status_code=404, detail="Prescription not found")
    if isinstance(prescription.get('created_at'), str):
        prescription['created_at'] = datetime.fromisoformat(prescription['created_at'])
    return prescription

@api_router.post("/prescriptions", response_model=PrescriptionBase)
async def create_prescription(prescription: PrescriptionCreate, current_user: dict = Depends(require_roles(UserRole.ADMIN, UserRole.DOCTOR))):
    patient = await db.patients.find_one({"id": prescription.patient_id}, {"_id": 0})
    doctor = await db.doctors.find_one({"id": prescription.doctor_id}, {"_id": 0})
    
    prescription_obj = PrescriptionBase(
        **prescription.model_dump(),
        patient_name=patient.get("name") if patient else None,
        doctor_name=doctor.get("name") if doctor else None
    )
    doc = prescription_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['medicines'] = [m.model_dump() if hasattr(m, 'model_dump') else m for m in doc['medicines']]
    await db.prescriptions.insert_one(doc)
    return prescription_obj

# ==================== INVENTORY ROUTES ====================

@api_router.get("/inventory", response_model=List[InventoryBase])
async def get_inventory(current_user: dict = Depends(get_current_user)):
    items = await db.inventory.find({}, {"_id": 0}).to_list(1000)
    for i in items:
        if isinstance(i.get('created_at'), str):
            i['created_at'] = datetime.fromisoformat(i['created_at'])
        if isinstance(i.get('updated_at'), str):
            i['updated_at'] = datetime.fromisoformat(i['updated_at'])
    return items

@api_router.get("/inventory/alerts")
async def get_inventory_alerts(current_user: dict = Depends(get_current_user)):
    # Get low stock items
    low_stock = await db.inventory.find({"$expr": {"$lte": ["$quantity", "$min_quantity"]}}, {"_id": 0}).to_list(100)
    
    # Get items expiring soon (within 30 days)
    from datetime import date
    today = date.today().isoformat()
    thirty_days = (date.today() + timedelta(days=30)).isoformat()
    expiring = await db.inventory.find({
        "expiry_date": {"$gte": today, "$lte": thirty_days}
    }, {"_id": 0}).to_list(100)
    
    return {"low_stock": low_stock, "expiring_soon": expiring}

@api_router.post("/inventory", response_model=InventoryBase)
async def create_inventory_item(item: InventoryCreate, current_user: dict = Depends(require_roles(UserRole.ADMIN, UserRole.ACCOUNTANT))):
    item_obj = InventoryBase(**item.model_dump())
    doc = item_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.inventory.insert_one(doc)
    return item_obj

@api_router.put("/inventory/{item_id}", response_model=InventoryBase)
async def update_inventory_item(item_id: str, item: InventoryUpdate, current_user: dict = Depends(require_roles(UserRole.ADMIN, UserRole.ACCOUNTANT))):
    existing = await db.inventory.find_one({"id": item_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Item not found")
    
    update_data = {k: v for k, v in item.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.inventory.update_one({"id": item_id}, {"$set": update_data})
    updated = await db.inventory.find_one({"id": item_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    if isinstance(updated.get('updated_at'), str):
        updated['updated_at'] = datetime.fromisoformat(updated['updated_at'])
    return updated

@api_router.delete("/inventory/{item_id}")
async def delete_inventory_item(item_id: str, current_user: dict = Depends(require_roles(UserRole.ADMIN))):
    result = await db.inventory.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"message": "Item deleted successfully"}

# ==================== INVOICES ROUTES ====================

@api_router.get("/invoices", response_model=List[InvoiceBase])
async def get_invoices(patient_id: Optional[str] = None, status: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if patient_id:
        query["patient_id"] = patient_id
    if status:
        query["status"] = status
    
    invoices = await db.invoices.find(query, {"_id": 0}).to_list(1000)
    for inv in invoices:
        if isinstance(inv.get('created_at'), str):
            inv['created_at'] = datetime.fromisoformat(inv['created_at'])
        if isinstance(inv.get('paid_at'), str):
            inv['paid_at'] = datetime.fromisoformat(inv['paid_at'])
    return invoices

@api_router.post("/invoices", response_model=InvoiceBase)
async def create_invoice(invoice: InvoiceCreate, current_user: dict = Depends(require_roles(UserRole.ADMIN, UserRole.ACCOUNTANT, UserRole.RECEPTIONIST))):
    patient = await db.patients.find_one({"id": invoice.patient_id}, {"_id": 0})
    
    subtotal = sum(item.total for item in invoice.items)
    total = subtotal + invoice.tax - invoice.discount
    
    invoice_obj = InvoiceBase(
        patient_id=invoice.patient_id,
        patient_name=patient.get("name") if patient else None,
        items=[item.model_dump() for item in invoice.items],
        subtotal=subtotal,
        tax=invoice.tax,
        discount=invoice.discount,
        total=total,
        payment_method=invoice.payment_method
    )
    doc = invoice_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.invoices.insert_one(doc)
    return invoice_obj

@api_router.put("/invoices/{invoice_id}/pay")
async def pay_invoice(invoice_id: str, payment_method: str = "cash", current_user: dict = Depends(require_roles(UserRole.ADMIN, UserRole.ACCOUNTANT, UserRole.RECEPTIONIST))):
    existing = await db.invoices.find_one({"id": invoice_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    await db.invoices.update_one({"id": invoice_id}, {
        "$set": {
            "status": "paid",
            "payment_method": payment_method,
            "paid_at": datetime.now(timezone.utc).isoformat()
        }
    })
    return {"message": "Invoice paid successfully"}

# ==================== VISITS ROUTES ====================

@api_router.get("/visits", response_model=List[VisitBase])
async def get_visits(patient_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if patient_id:
        query["patient_id"] = patient_id
    
    visits = await db.visits.find(query, {"_id": 0}).to_list(1000)
    for v in visits:
        if isinstance(v.get('created_at'), str):
            v['created_at'] = datetime.fromisoformat(v['created_at'])
    return visits

@api_router.post("/visits", response_model=VisitBase)
async def create_visit(visit: VisitCreate, current_user: dict = Depends(require_roles(UserRole.ADMIN, UserRole.DOCTOR))):
    patient = await db.patients.find_one({"id": visit.patient_id}, {"_id": 0})
    doctor = await db.doctors.find_one({"id": visit.doctor_id}, {"_id": 0})
    
    visit_obj = VisitBase(
        **visit.model_dump(),
        patient_name=patient.get("name") if patient else None,
        doctor_name=doctor.get("name") if doctor else None
    )
    doc = visit_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.visits.insert_one(doc)
    return visit_obj

# ==================== MEDICAL FILES ROUTES ====================

@api_router.post("/patients/{patient_id}/files")
async def upload_medical_file(
    patient_id: str,
    file: UploadFile = File(...),
    description: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    patient = await db.patients.find_one({"id": patient_id}, {"_id": 0})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    content = await file.read()
    file_data = base64.b64encode(content).decode('utf-8')
    
    file_obj = MedicalFileBase(
        patient_id=patient_id,
        file_name=file.filename,
        file_type=file.content_type,
        file_size=len(content),
        file_data=file_data,
        description=description,
        uploaded_by=current_user["id"]
    )
    doc = file_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.medical_files.insert_one(doc)
    
    return {"message": "File uploaded successfully", "file_id": file_obj.id}

@api_router.get("/patients/{patient_id}/files")
async def get_patient_files(patient_id: str, current_user: dict = Depends(get_current_user)):
    files = await db.medical_files.find({"patient_id": patient_id}, {"_id": 0, "file_data": 0}).to_list(100)
    return files

@api_router.get("/files/{file_id}")
async def get_file(file_id: str, current_user: dict = Depends(get_current_user)):
    file = await db.medical_files.find_one({"id": file_id}, {"_id": 0})
    if not file:
        raise HTTPException(status_code=404, detail="File not found")
    return file

# ==================== AI ASSISTANT ROUTES ====================

@api_router.post("/ai/assistant", response_model=AIAssistantResponse)
async def ai_assistant(request: AIAssistantRequest, current_user: dict = Depends(get_current_user)):
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    api_key = os.environ.get('EMERGENT_LLM_KEY')
    if not api_key:
        raise HTTPException(status_code=500, detail="AI service not configured")
    
    # Build context
    context_parts = []
    if request.patient_id:
        patient = await db.patients.find_one({"id": request.patient_id}, {"_id": 0})
        if patient:
            context_parts.append(f"Patient Info: Name: {patient.get('name')}, Age: {patient.get('age')}, Gender: {patient.get('gender')}, Medical History: {patient.get('medical_history', 'N/A')}, Allergies: {patient.get('allergies', 'N/A')}")
            
            visits = await db.visits.find({"patient_id": request.patient_id}, {"_id": 0}).to_list(10)
            if visits:
                visits_text = "\n".join([f"- {v.get('visit_date')}: {v.get('chief_complaint')} - Diagnosis: {v.get('diagnosis', 'N/A')}" for v in visits])
                context_parts.append(f"Recent Visits:\n{visits_text}")
    
    if request.context:
        context_parts.append(request.context)
    
    system_message = """You are ShifaFlow AI, a medical assistant for clinic management. You help doctors and medical staff with:
1. Suggesting preliminary diagnoses based on symptoms (always remind this is not a final diagnosis)
2. Organizing patient records
3. Medication reminders and interaction checks
4. Analyzing medical history patterns
5. Generating smart reports

Always respond in the same language as the user's message (Arabic or English).
Be professional, accurate, and remind users that AI suggestions should be verified by qualified medical professionals.
"""
    
    if context_parts:
        system_message += f"\n\nCurrent Context:\n{chr(10).join(context_parts)}"
    
    try:
        chat = LlmChat(
            api_key=api_key,
            session_id=f"clinic-{current_user['id']}-{uuid.uuid4()}",
            system_message=system_message
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(text=request.message)
        response = await chat.send_message(user_message)
        
        # Store chat history
        await db.ai_chats.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": current_user["id"],
            "patient_id": request.patient_id,
            "message": request.message,
            "response": response,
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        
        return AIAssistantResponse(response=response)
    except Exception as e:
        logger.error(f"AI Assistant error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI service error: {str(e)}")

# ==================== REPORTS ROUTES ====================

@api_router.get("/reports/dashboard")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    from datetime import date
    today = date.today().isoformat()
    
    total_patients = await db.patients.count_documents({})
    total_doctors = await db.doctors.count_documents({"is_active": True})
    today_appointments = await db.appointments.count_documents({"appointment_date": today})
    pending_invoices = await db.invoices.count_documents({"status": "pending"})
    
    # Recent appointments
    recent_appointments = await db.appointments.find({}, {"_id": 0}).sort("created_at", -1).to_list(5)
    
    # Revenue stats
    paid_invoices = await db.invoices.find({"status": "paid"}, {"_id": 0}).to_list(1000)
    total_revenue = sum(inv.get("total", 0) for inv in paid_invoices)
    
    return {
        "total_patients": total_patients,
        "total_doctors": total_doctors,
        "today_appointments": today_appointments,
        "pending_invoices": pending_invoices,
        "total_revenue": total_revenue,
        "recent_appointments": recent_appointments
    }

@api_router.get("/reports/financial")
async def get_financial_report(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: dict = Depends(require_roles(UserRole.ADMIN, UserRole.ACCOUNTANT))
):
    query = {"status": "paid"}
    if start_date and end_date:
        query["paid_at"] = {"$gte": start_date, "$lte": end_date}
    
    invoices = await db.invoices.find(query, {"_id": 0}).to_list(1000)
    
    total_revenue = sum(inv.get("total", 0) for inv in invoices)
    total_tax = sum(inv.get("tax", 0) for inv in invoices)
    total_discount = sum(inv.get("discount", 0) for inv in invoices)
    
    return {
        "total_revenue": total_revenue,
        "total_tax": total_tax,
        "total_discount": total_discount,
        "invoice_count": len(invoices),
        "invoices": invoices
    }

# ==================== ROOT ROUTE ====================

@api_router.get("/")
async def root():
    return {"message": "ShifaFlow Clinic Management System API", "version": "1.0.0"}

# ==================== PUBLIC ROUTES (NO AUTH REQUIRED) ====================

@api_router.get("/public/clinic-info")
async def get_public_clinic_info():
    """Public endpoint to get clinic name and logo for login page - no auth required"""
    settings = await db.clinic_settings.find_one({"id": "clinic_settings"}, {"_id": 0})
    if not settings:
        return {
            "name": "ShifaFlow Clinic",
            "name_ar": "عيادة شفاء فلو",
            "logo": None
        }
    return {
        "name": settings.get("name", "ShifaFlow Clinic"),
        "name_ar": settings.get("name_ar", "عيادة شفاء فلو"),
        "logo": settings.get("logo")
    }

@api_router.get("/public/users-list")
async def get_public_users_list():
    """Public endpoint to get users list for login dropdown - no auth required"""
    users = await db.users.find({"is_active": True}, {"_id": 0, "password_hash": 0}).to_list(100)
    return [
        {
            "id": u.get("id"),
            "name": u.get("name"),
            "email": u.get("email"),
            "role": u.get("role")
        }
        for u in users
    ]

# ==================== CLINIC SETTINGS ROUTES ====================

@api_router.get("/settings/clinic")
async def get_clinic_settings(current_user: dict = Depends(get_current_user)):
    settings = await db.clinic_settings.find_one({"id": "clinic_settings"}, {"_id": 0})
    if not settings:
        # Return default settings
        default_settings = ClinicSettings()
        return default_settings.model_dump()
    return settings

@api_router.put("/settings/clinic")
async def update_clinic_settings(settings: ClinicSettingsUpdate, current_user: dict = Depends(require_roles(UserRole.ADMIN))):
    update_data = {k: v for k, v in settings.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.clinic_settings.update_one(
        {"id": "clinic_settings"},
        {"$set": update_data},
        upsert=True
    )
    
    updated = await db.clinic_settings.find_one({"id": "clinic_settings"}, {"_id": 0})
    return updated

@api_router.post("/settings/clinic/logo")
async def upload_clinic_logo(
    file: UploadFile = File(...),
    current_user: dict = Depends(require_roles(UserRole.ADMIN))
):
    content = await file.read()
    logo_data = base64.b64encode(content).decode('utf-8')
    logo_url = f"data:{file.content_type};base64,{logo_data}"
    
    await db.clinic_settings.update_one(
        {"id": "clinic_settings"},
        {"$set": {"logo": logo_url, "updated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )
    
    return {"message": "Logo uploaded successfully", "logo": logo_url}

# ==================== DOCTOR PHOTO ROUTES ====================

@api_router.post("/doctors/{doctor_id}/photo")
async def upload_doctor_photo(
    doctor_id: str,
    file: UploadFile = File(...),
    current_user: dict = Depends(require_roles(UserRole.ADMIN))
):
    doctor = await db.doctors.find_one({"id": doctor_id}, {"_id": 0})
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    content = await file.read()
    photo_data = base64.b64encode(content).decode('utf-8')
    photo_url = f"data:{file.content_type};base64,{photo_data}"
    
    await db.doctors.update_one({"id": doctor_id}, {"$set": {"photo": photo_url}})
    
    return {"message": "Photo uploaded successfully", "photo": photo_url}

# ==================== USER PERMISSIONS ROUTES ====================

def get_default_permissions(role: str) -> dict:
    permissions = {
        "admin": {
            "can_manage_patients": True,
            "can_manage_doctors": True,
            "can_manage_appointments": True,
            "can_manage_prescriptions": True,
            "can_manage_inventory": True,
            "can_manage_finance": True,
            "can_use_ai": True,
            "can_manage_users": True,
            "can_view_reports": True
        },
        "doctor": {
            "can_manage_patients": True,
            "can_manage_doctors": False,
            "can_manage_appointments": True,
            "can_manage_prescriptions": True,
            "can_manage_inventory": False,
            "can_manage_finance": False,
            "can_use_ai": True,
            "can_manage_users": False,
            "can_view_reports": True
        },
        "receptionist": {
            "can_manage_patients": True,
            "can_manage_doctors": False,
            "can_manage_appointments": True,
            "can_manage_prescriptions": False,
            "can_manage_inventory": False,
            "can_manage_finance": True,
            "can_use_ai": False,
            "can_manage_users": False,
            "can_view_reports": False
        },
        "accountant": {
            "can_manage_patients": False,
            "can_manage_doctors": False,
            "can_manage_appointments": False,
            "can_manage_prescriptions": False,
            "can_manage_inventory": True,
            "can_manage_finance": True,
            "can_use_ai": False,
            "can_manage_users": False,
            "can_view_reports": True
        }
    }
    return permissions.get(role, permissions["receptionist"])

@api_router.get("/users/{user_id}/permissions")
async def get_user_permissions(user_id: str, current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check for custom permissions
    custom_permissions = await db.user_permissions.find_one({"user_id": user_id}, {"_id": 0})
    
    if custom_permissions:
        return custom_permissions
    
    # Return default permissions based on role
    return {"user_id": user_id, **get_default_permissions(user["role"])}

@api_router.put("/users/{user_id}/permissions")
async def update_user_permissions(
    user_id: str,
    permissions: UserPermissions,
    current_user: dict = Depends(require_roles(UserRole.ADMIN))
):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    perm_data = permissions.model_dump()
    perm_data["user_id"] = user_id
    perm_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.user_permissions.update_one(
        {"user_id": user_id},
        {"$set": perm_data},
        upsert=True
    )
    
    return {"message": "Permissions updated successfully", **perm_data}

# Include router and middleware
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
