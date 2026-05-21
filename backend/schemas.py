from pydantic import BaseModel
from typing import Optional, List, Any
import datetime

class UserCreate(BaseModel):
    username: str
    email: str
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    free_runs_used: int
    is_upgraded: bool

    class Config:
        from_attributes = True

class JobStartRequest(BaseModel):
    resume_text: str
    job_description: str
    username: Optional[str] = None

class JobStatusResponse(BaseModel):
    job_id: str
    status: str
    final_score: Optional[float] = None
    interview_questions: Optional[List[str]] = None

class IterationResponse(BaseModel):
    iteration_number: int
    resume_content: str
    critic_score: float
    critic_feedback: str
    created_at: datetime.datetime
class ChatRequest(BaseModel):
    message: str

