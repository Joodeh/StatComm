from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Literal
from datetime import datetime

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://localhost:5413"],
    allow_methods=["*"],
    allow_headers=["*"],
)

from database import Base, engine
import models

Base.metadata.create_all(engine)

from alerts import router as alerts_router
from lab_results import router as lab_results_router
from login import router as login_router
from staff import router as staff_router



app.include_router(alerts_router)
app.include_router(lab_results_router)
app.include_router(login_router)
app.include_router(staff_router)

@app.get("/")
def index():
    return {"HI THIS IS A TEST THINGY"}

class LabResult(BaseModel):
    sampleId: int
    patientName: str
    patientBed: int
    testName: str
    doctor: str
    priority: Literal["routine", "urgent"]
    summary: str
    notes: str = ""
    timeSent: datetime | None = None
    acknowledged: bool = False
results = []
@app.get("/results")
def get_results():
    return results 
@app.post("/results")
def submit_results(result: LabResult):
    result.timeSent = datetime.now()
    results.append(result)
    return result