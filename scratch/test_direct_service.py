import os
import sys
import asyncio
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
from src.apps.services.dashboard_service import DashboardService
from src.apps.repositories.portfolio_repository import PortfolioRepository
from src.apps.dependencies.supabase import get_supabase_client

# The user ID from our database inspect:
USER_ID = UUID("30e0ace8-14dc-4899-a8fc-37356f6ae648")

async def main():
    app = create_app()
    
    # Manually trigger lifespan to initialize app.state
    async with app.router.lifespan_context(app):
        portfolio_repo = PortfolioRepository(get_supabase_client())
        
        # Instantiate service
        service = DashboardService(
            portfolio_repository=portfolio_repo,
            market_data_service=getattr(app.state, "market_data_service", None),
            sandbox_service=getattr(app.state, "binance_sandbox_service", None),
            simulation_store=getattr(app.state, "simulation_store", None),
            app_state=app.state,
        )
        
        print(f"\nself._sandbox_service is None? {service._sandbox_service is None}")
        print(f"self._market_data_service is None? {service._market_data_service is None}")
        
        # Fetch credentials
        credentials_resp = portfolio_repo._client.table("exchange_credentials").select("exchange_name,connection_status").eq("user_id", str(USER_ID)).execute()
        print(f"Credentials from DB: {credentials_resp.data}")
        
        # Call get_portfolio
        res = await service.get_portfolio(USER_ID)
        print("\nResult of get_portfolio:")
        print(res.model_dump())

if __name__ == "__main__":
    asyncio.run(main())
