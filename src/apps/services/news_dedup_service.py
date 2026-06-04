"""Deterministic semantic-ish clustering for news items."""

from __future__ import annotations

import re
from uuid import uuid5, NAMESPACE_URL

from src.apps.schemas.news import NewsCluster, NewsItem


class NewsDedupService:
    def cluster(self, items: list[NewsItem]) -> list[NewsCluster]:
        groups: dict[str, list[NewsItem]] = {}
        for item in items:
            groups.setdefault(self.cluster_key(item), []).append(item)

        clusters: list[NewsCluster] = []
        for key, members in groups.items():
            representative = max(
                members,
                key=lambda item: (item.importance_score, item.fact_score, item.crawled_at),
            )
            cluster_id = uuid5(NAMESPACE_URL, key)
            updated_members = [member.model_copy(update={"cluster_id": cluster_id}) for member in members]
            clusters.append(
                NewsCluster(
                    id=cluster_id,
                    cluster_key=key,
                    representative_news_item_id=representative.id,
                    member_count=len(members),
                    cluster_importance_score=max(item.importance_score for item in members),
                    items=updated_members,
                )
            )
        clusters.sort(key=lambda cluster: cluster.cluster_importance_score, reverse=True)
        return clusters

    def cluster_key(self, item: NewsItem) -> str:
        text = f"{item.headline} {item.body_text}".lower()
        tokens = re.findall(r"[a-z0-9]+", text)
        important = [token for token in tokens if len(token) > 3][:8]
        return "-".join(important) or item.headline.lower()
