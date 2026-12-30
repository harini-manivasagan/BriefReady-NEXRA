from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from ai_engine import analyze_brief

app = FastAPI(title="BriefReady API")

# Allow frontend (localhost + Vercel) to call this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class BriefRequest(BaseModel):
    message: str


@app.get("/")
def health_check():
    return {"status": "ok", "service": "BriefReady API"}


@app.post("/analyze")
def analyze(req: BriefRequest):
    if not req.message or not req.message.strip():
        raise HTTPException(status_code=400, detail="Client message cannot be empty.")
    try:
        return analyze_brief(req.message)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
