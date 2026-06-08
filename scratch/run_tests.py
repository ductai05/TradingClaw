import os
import sys
import pytest

# Add project root to sys.path
project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if project_root not in sys.path:
    sys.path.insert(0, project_root)

# Set test environment settings
os.environ["ENVIRONMENT"] = "testing"
os.environ["SUPABASE_URL"] = "http://localhost:54321"
os.environ["SUPABASE_SERVICE_ROLE_KEY"] = "test-service-role-key"
os.environ["SUPABASE_JWT_SECRET"] = "test-jwt-secret-for-unit-tests-safe"
os.environ["CREDENTIAL_ENCRYPTION_KEY"] = "unused-test-key"

def main():
    exit_code = pytest.main([
        "-v",
        "src/apps/tests/api/test_dashboard_routes.py"
    ])
    sys.exit(exit_code)

if __name__ == "__main__":
    main()
