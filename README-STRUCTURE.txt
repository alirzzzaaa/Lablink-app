LabLink project layout (use THIS folder only)

lablink mobile application/
  LabLinkMobile/     -> Mobile frontend (React Native / Expo)
  lablink-backend/   -> Backend API (FastAPI + SQLite lablink.db + .env)
  lablink-frontend/  -> Optional web frontend (Vite React)
  docs are inside LabLinkMobile/docs/

Run backend from:
  cd "lablink mobile application\lablink-backend"
  .\venv\Scripts\activate
  python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

Gmail OTP settings: lablink-backend\.env
Database file:       lablink-backend\lablink.db

Do NOT use implementation\lablink-backend if it still exists — that is an old duplicate.
