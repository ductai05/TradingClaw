import pytest
from uuid import uuid4

from src.apps.schemas.agent_results import AgentResultCreate
from src.apps.services.agent_result_service import AgentResultService


@pytest.mark.asyncio
async def test_ingest_result(fake_agent_result_repo):
    service = AgentResultService(fake_agent_result_repo)
    user_id = uuid4()
    data = AgentResultCreate(
        user_id=user_id,
        agent_name="test_agent",
        asset_symbol="BTCUSDT",
        insight_type="technical",
        summary="Test summary",
        payload={"test": "data"},
    )
    result = await service.ingest_result(data)
    
    assert result.user_id == user_id
    assert result.agent_name == "test_agent"
    assert result.payload == {"test": "data"}
    assert result.id is not None
    assert result.created_at is not None

@pytest.mark.asyncio
async def test_list_results(fake_agent_result_repo):
    service = AgentResultService(fake_agent_result_repo)
    user_id = uuid4()
    
    # Ingest a few results
    for i in range(3):
        data = AgentResultCreate(
            user_id=user_id,
            agent_name="test_agent",
            asset_symbol="BTCUSDT",
            insight_type="technical",
            summary=f"Summary {i}",
            payload={"index": i},
        )
        await service.ingest_result(data)
        
    # Ingest for another user
    await service.ingest_result(AgentResultCreate(
        user_id=uuid4(),
        agent_name="test_agent",
        asset_symbol="ETHUSDT",
        insight_type="fundamental",
        summary="Other user summary",
        payload={"other": True},
    ))
    
    results = await service.list_results(user_id)
    assert len(results) == 3
    # The fake repo sorts by _seq reverse
    assert results[0].payload == {"index": 2}
    assert results[1].payload == {"index": 1}
    assert results[2].payload == {"index": 0}

    # Test limit and offset
    results_paged = await service.list_results(user_id, limit=2, offset=1)
    assert len(results_paged) == 2
    assert results_paged[0].payload == {"index": 1}
    assert results_paged[1].payload == {"index": 0}
