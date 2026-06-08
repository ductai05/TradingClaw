import os
import sys
import asyncio

# Add project root to sys.path
project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if project_root not in sys.path:
    sys.path.insert(0, project_root)

from src.apps.dependencies.supabase import get_supabase_client

async def main():
    try:
        client = get_supabase_client()
        
        # 1. Fetch credentials
        credentials_resp = client.table("exchange_credentials").select("*").execute()
        print("=== EXCHANGE CREDENTIALS ===")
        for row in credentials_resp.data:
            print(f"ID: {row.get('id')}, User ID: {row.get('user_id')}, Exchange Name: {row.get('exchange_name')}, Connection Status: {row.get('connection_status')}")
            
        # 2. Fetch snapshots
        snapshots_resp = client.table("portfolio_snapshots").select("*").order("created_at", desc=True).limit(20).execute()
        print("\n=== PORTFOLIO SNAPSHOTS ===")
        for row in snapshots_resp.data:
            print(f"ID: {row.get('id')}, User ID: {row.get('user_id')}, Exchange: {row.get('exchange')}, Total Value USD: {row.get('total_value_usd')}, Created At: {row.get('created_at')}")
            
        # 3. Fetch balances
        balances_resp = client.table("balances").select("*").execute()
        print("\n=== BALANCES ===")
        for row in balances_resp.data:
            print(f"ID: {row.get('id')}, User ID: {row.get('user_id')}, Exchange: {row.get('exchange')}, Asset Symbol: {row.get('asset_symbol')}, Total: {row.get('total')}, Available: {row.get('available')}, Locked: {row.get('locked')}")
            
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    asyncio.run(main())
