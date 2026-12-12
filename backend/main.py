from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

from database import Base, engine
import models

Base.metadata.create_all(engine)

from alerts import router as alerts_router

app.include_router(alerts_router)

@app.get("/")
def index():
    return {"HI THIS IS A TEST THINGY"}