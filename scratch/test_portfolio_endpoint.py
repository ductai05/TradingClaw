import os
import sys
import asyncio
import httpx
import logging
from uuid import UUID

# Configure logging to output to stdout
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    stream=sys.stdout
)

# Add project root to sys.path
project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if project_root not in sys.path:
    sys.path.insert(0, project_root)

# Set environment
os.environ["ENVIRONMENT"] = "development"

from src.apps.main import create_app
from src.apps.tests.conftest import create_test_jwt
from src.apps.core.config import get_settings

# The user ID from our database inspect:
USER_ID = UUID("30e0ace8-14dc-4899-a8fc-37356f6ae648")

async def main():
    settings = get_settings()
    app = create_app()
    
    # Generate JWT for this user
    token = create_test_jwt(USER_ID, secret=settings.SUPABASE_JWT_SECRET, issuer=settings.SUPABASE_JWT_ISSUER)
    headers = {"Authorization": f"Bearer {token}"}
    
    print("\nTesting GET /api/v1/dashboard/portfolio...")
    # Use ASGITransport to call the FastAPI app with lifespan active
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/dashboard/portfolio", headers=headers)
        print(f"Status Code: {response.status_code}")
        print("Response Body:")
        import json
        print(json.dumps(response.json(), indent=2))

if __name__ == "__main__":
    asyncio.run(main())
