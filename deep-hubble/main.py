from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import sqlite3
import hashlib
import sys
import io

app = FastAPI()

# Enable CORS for local testing from any origin
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_FILE = "gfg_clone.db"

# Pydantic Models for validation
class UserRegister(BaseModel):
    username: str
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class CodeExecution(BaseModel):
    code: str

def get_db_connection():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row  # This enables column access by name: row['col_name']
    return conn

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

@app.post("/api/register", status_code=status.HTTP_201_CREATED)
def register(user: UserRegister):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    hashed_password = hash_password(user.password)
    
    try:
        cursor.execute(
            "INSERT INTO users (username, password_hash) VALUES (?, ?)",
            (user.username, hashed_password)
        )
        conn.commit()
        return {"message": "User registered successfully"}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="Username already exists")
    finally:
        conn.close()

@app.post("/api/login")
def login(user: UserLogin):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    hashed_password = hash_password(user.password)
    
    cursor.execute(
        "SELECT id, username FROM users WHERE username = ? AND password_hash = ?",
        (user.username, hashed_password)
    )
    user_record = cursor.fetchone()
    conn.close()
    
    if user_record:
        # In a real app we'd return a JWT. For this demo, we return a simple success token.
        return {
            "message": "Login successful", 
            "user": {"id": user_record["id"], "username": user_record["username"]},
            "token": f"fake-jwt-token-for-{user.username}"
        }
    else:
        raise HTTPException(status_code=401, detail="Invalid username or password")

@app.get("/api/problems")
def get_problems():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Exclude heavy columns like description and starter_code from the list view
    cursor.execute("SELECT id, title, difficulty, category, acceptance FROM problems")
    problems = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return {"problems": problems}

@app.get("/api/problems/{problem_id}")
def get_problem(problem_id: int):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM problems WHERE id = ?", (problem_id,))
    problem = cursor.fetchone()
    conn.close()
    
    if problem:
        return {"problem": dict(problem)}
    else:
        raise HTTPException(status_code=404, detail="Problem not found")

@app.post("/api/execute/python")
def execute_python(request: CodeExecution):
    # Capture standard output
    old_stdout = sys.stdout
    redirected_output = sys.stdout = io.StringIO()
    
    error_msg = None
    try:
        # Execute the code dynamically. Note: In production this MUST be sandboxed!
        exec(request.code, {})
    except Exception as e:
        error_msg = str(e)
    finally:
        sys.stdout = old_stdout
        
    output = redirected_output.getvalue()
    if error_msg:
        output += f"\nError: {error_msg}"
        
    return {"output": output}
        
# Serve all static files in the current directory as the frontend UI
app.mount("/", StaticFiles(directory=".", html=True), name="static")
        
