from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Literal

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def index():
    return {"HI THIS IS A TEST THINGY"}

class LabResult(BaseModel):
    patientName: str
    patientBed: str
    patientUrgent: Literal["non-urgent", "medium-urgent", "highly-urgent"]

results = []
@app.get("/results")
def get_results():
    return results 
@app.post("/results")
def submit_results(result: LabResult):
    results.append(result)
    return result