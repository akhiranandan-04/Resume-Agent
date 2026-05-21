from sqlalchemy import Column, Integer, String, Float, Text, DateTime, Boolean
from database import Base
import datetime

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String)
    password_hash = Column(String)
    free_runs_used = Column(Integer, default=0)
    is_upgraded = Column(Boolean, default=False)

class JobRun(Base):
    __tablename__ = "job_runs"

    id = Column(String, primary_key=True, index=True)
    username = Column(String, nullable=True, index=True)
    status = Column(String, default="running") # running, completed, failed
    original_resume = Column(Text, nullable=True)
    job_description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    final_score = Column(Float, nullable=True)
    interview_questions = Column(Text, nullable=True)


class ResumeIteration(Base):
    __tablename__ = "resume_iterations"
    
    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(String, index=True)
    iteration_number = Column(Integer)
    resume_content = Column(Text)
    critic_score = Column(Float)
    critic_feedback = Column(Text)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

