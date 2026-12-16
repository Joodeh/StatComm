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
from samples import router as samples_router
from staff import router as staff_router
from beds import router as beds_router
from password import router as password_router


app.include_router(alerts_router)
app.include_router(lab_results_router)
app.include_router(login_router)
app.include_router(samples_router)
app.include_router(staff_router)
app.include_router(beds_router)
app.include_router(password_router)

@app.get("/")
def index():
    return {"HI THIS IS A TEST THINGY"}

