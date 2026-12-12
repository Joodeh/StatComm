from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

# The engine is the connection to the SQLite file (statcomm.db).
# check_same_thread=False lets FastAPI use the file from different threads.
engine = create_engine(
    "sqlite:///statcomm.db",
    connect_args={"check_same_thread": False},
)

# A "session" is one conversation with the database. SessionLocal makes new ones.
SessionLocal = sessionmaker(bind=engine)


# Every table class in models.py inherits from this Base.
class Base(DeclarativeBase):
    pass


# FastAPI endpoints ask for this to get a session. "yield" hands the session
# to the endpoint, and "finally" closes it afterwards even if an error happened.
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
