import uvicorn
import os
import sys
import subprocess

# Ensure the app directory is in the path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))


def run_migrations():
    print("Checking for pending migrations...")
    try:
        # Since we're running with uv run, alembic should be in the environment
        subprocess.run(["alembic", "upgrade", "head"], check=True)
    except Exception as e:
        print(f"Migration check/run failed: {e}")


if __name__ == "__main__":
    run_migrations()
    uvicorn.run("app.main:app", host="0.0.0.0", port=8001, reload=True)
