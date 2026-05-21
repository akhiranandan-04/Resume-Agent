from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends, BackgroundTasks, HTTPException
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
import uuid
import asyncio
import os
import tempfile
import json
import hashlib
from pydantic import BaseModel

import models, schemas, database
from database import engine, get_db
from agent import agent_executor

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Resume Agent API")

# Configure CORS for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory store for active websockets per job_id
manager = {}

async def run_agent_workflow(job_id: str, resume_text: str, job_description: str, db: Session, user_feedback: str = None):
    print(f"Starting agent workflow for job: {job_id} (Feedback: {user_feedback})")
    
    # Check if there are existing iterations to resume from
    latest_iter = db.query(models.ResumeIteration).filter(models.ResumeIteration.job_id == job_id).order_by(models.ResumeIteration.iteration_number.desc()).first()
    
    if latest_iter and user_feedback:
        start_iteration = latest_iter.iteration_number
        current_score = latest_iter.critic_score
        current_resume = latest_iter.resume_content
        critic_feedback = f"User Feedback: {user_feedback}"
        status_updates = [f"Analyzing custom request: '{user_feedback}'"]
    else:
        start_iteration = 0
        current_score = 0.0
        current_resume = resume_text
        critic_feedback = ""
        status_updates = ["Initializing multi-pass optimizer..."]

    initial_state = {
        "job_id": job_id,
        "original_resume": resume_text or (latest_iter.resume_content if latest_iter else ""),
        "job_description": job_description,
        "current_resume": current_resume,
        "iteration": start_iteration,
        "critic_score": current_score,
        "critic_feedback": critic_feedback,
        "history": [],
        "status_updates": status_updates
    }
    
    generated_questions = []
    
    # Accumulate updates so we don't lose state (e.g. current_resume or iteration) across steps
    current_state = initial_state.copy()
    
    # Run the graph and stream events
    async for event in agent_executor.astream(initial_state, stream_mode="updates"):
        # `event` is a dict of the form {node_name: {state_updates}}
        for node_name, state_update in event.items():
            print(f"[{job_id}] Node completed: {node_name}")
            
            # Merge updates into current_state accumulator
            for key, val in state_update.items():
                if val is not None:
                    current_state[key] = val
            
            # Extract generated interview questions
            if "interview_questions" in state_update:
                generated_questions = state_update["interview_questions"]
                
            # Stream status updates to websocket
            if "status_updates" in state_update and job_id in manager:
                for update in state_update["status_updates"]:
                    try:
                        await manager[job_id].send_json({
                            "type": "status_update",
                            "node": node_name,
                            "message": update,
                            "iteration": current_state.get("iteration", 0),
                            "critic_score": current_state.get("critic_score", 0.0)
                        })
                    except Exception as e:
                        print(f"WebSocket send error: {e}")
            
            # Save iteration to DB if critic review happened
            if node_name == "critic_review":
                iteration_record = models.ResumeIteration(
                    job_id=job_id,
                    iteration_number=current_state.get("iteration", 0),
                    resume_content=current_state.get("current_resume", ""),
                    critic_score=current_state.get("critic_score", 0.0),
                    critic_feedback=current_state.get("critic_feedback", "")
                )
                db.add(iteration_record)
                db.commit()

            # Small delay to simulate thinking for UI visualization
            await asyncio.sleep(1)

    # Workflow finished
    if job_id in manager:
        try:
            await manager[job_id].send_json({"type": "workflow_complete"})
            # await manager[job_id].close()
        except:
            pass
    
    # Update job status
    db_job = db.query(models.JobRun).filter(models.JobRun.id == job_id).first()
    if db_job:
        db_job.status = "completed"
        if generated_questions:
            db_job.interview_questions = json.dumps(generated_questions)
        # We can extract final score from DB
        final_iter = db.query(models.ResumeIteration).filter(models.ResumeIteration.job_id == job_id).order_by(models.ResumeIteration.iteration_number.desc()).first()
        if final_iter:
            db_job.final_score = final_iter.critic_score
        db.commit()


class UpgradeRequest(BaseModel):
    username: str

@app.post("/signup", response_model=schemas.UserResponse)
def signup(user_data: schemas.UserCreate, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter(models.User.username == user_data.username).first()
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    password_hash = hashlib.sha256(user_data.password.encode()).hexdigest()
    db_user = models.User(
        username=user_data.username,
        email=user_data.email,
        password_hash=password_hash,
        free_runs_used=0,
        is_upgraded=False
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

@app.post("/login", response_model=schemas.UserResponse)
def login(login_data: schemas.UserLogin, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.username == login_data.username).first()
    if not db_user:
        raise HTTPException(status_code=400, detail="Invalid username or password")
    
    expected_hash = hashlib.sha256(login_data.password.encode()).hexdigest()
    if db_user.password_hash != expected_hash:
        raise HTTPException(status_code=400, detail="Invalid username or password")
        
    return db_user

@app.post("/users/upgrade")
def upgrade_user(req: UpgradeRequest, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.username == req.username).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    db_user.is_upgraded = True
    db.commit()
    return {"status": "success", "username": db_user.username, "is_upgraded": True}

@app.post("/jobs", response_model=schemas.JobStatusResponse)
async def start_job(request: schemas.JobStartRequest, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    if not request.username:
        raise HTTPException(status_code=401, detail="Authentication required. Please sign up or log in.")
    user = db.query(models.User).filter(models.User.username == request.username).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid user. Please sign up or log in.")
    
    if not user.is_upgraded and user.free_runs_used >= 1:
        raise HTTPException(status_code=403, detail="Limit reached. Please upgrade to unlimited access.")
    if user.free_runs_used == 0:
        user.free_runs_used = 1
        db.commit()

    job_id = str(uuid.uuid4())
    new_job = models.JobRun(
        id=job_id, 
        username=request.username,
        status="running",
        original_resume=request.resume_text,
        job_description=request.job_description
    )
    db.add(new_job)
    db.commit()
    db.refresh(new_job)
    
    background_tasks.add_task(run_agent_workflow, job_id, request.resume_text, request.job_description, db, None)
    
    return schemas.JobStatusResponse(job_id=job_id, status="running")

@app.websocket("/ws/{job_id}")
async def websocket_endpoint(websocket: WebSocket, job_id: str):
    await websocket.accept()
    manager[job_id] = websocket
    try:
        while True:
            data = await websocket.receive_text()
            # Can handle incoming messages if needed
    except WebSocketDisconnect:
        del manager[job_id]

@app.get("/jobs/{job_id}", response_model=schemas.JobStatusResponse)
def get_job_status(job_id: str, db: Session = Depends(get_db)):
    job = db.query(models.JobRun).filter(models.JobRun.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    questions = None
    if job.interview_questions:
        try:
            questions = json.loads(job.interview_questions)
        except Exception as e:
            print(f"Error decoding interview questions: {e}")
            
    return schemas.JobStatusResponse(
        job_id=job.id,
        status=job.status,
        final_score=job.final_score,
        interview_questions=questions
    )

@app.get("/jobs/{job_id}/iterations", response_model=List[schemas.IterationResponse])
def get_job_iterations(job_id: str, db: Session = Depends(get_db)):
    iterations = db.query(models.ResumeIteration).filter(models.ResumeIteration.job_id == job_id).order_by(models.ResumeIteration.iteration_number.asc()).all()
    return iterations

@app.get("/jobs/{job_id}/download")
def download_resume_pdf(job_id: str, db: Session = Depends(get_db)):
    final_iter = db.query(models.ResumeIteration).filter(models.ResumeIteration.job_id == job_id).order_by(models.ResumeIteration.iteration_number.desc()).first()
    if not final_iter:
        raise HTTPException(status_code=404, detail="Optimized resume not found for this job ID")
    
    temp_dir = tempfile.gettempdir()
    filepath = os.path.join(temp_dir, f"resume_{job_id}.pdf")
    
    from pdf_generator import generate_ats_pdf
    generate_ats_pdf(final_iter.resume_content, filepath)
    
    return FileResponse(
        path=filepath,
        filename="optimized_resume.pdf",
        media_type="application/pdf"
    )

@app.post("/jobs/{job_id}/chat", response_model=schemas.JobStatusResponse)
async def chat_with_agent(job_id: str, request: schemas.ChatRequest, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    job = db.query(models.JobRun).filter(models.JobRun.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
        
    if not job.username:
        raise HTTPException(status_code=401, detail="Authentication required. Please log in.")
    user = db.query(models.User).filter(models.User.username == job.username).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid user session.")
    if not user.is_upgraded:
        raise HTTPException(status_code=403, detail="Limit reached. Please upgrade to unlimited access.")

    # Mark job status as running again
    job.status = "running"
    db.commit()
    
    # Trigger workflow with the user's feedback
    background_tasks.add_task(run_agent_workflow, job_id, job.original_resume or "", job.job_description or "", db, request.message)
    
    return schemas.JobStatusResponse(job_id=job_id, status="running")


