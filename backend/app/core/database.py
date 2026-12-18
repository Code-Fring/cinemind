from prisma import Prisma
from .config import get_settings
import logging

logger = logging.getLogger(__name__)

_prisma_client: Prisma | None = None


async def get_prisma() -> Prisma:
    global _prisma_client
    if _prisma_client is None:
        _prisma_client = Prisma(
            datasource={
                "url": get_settings().database_url
            },
            auto_register=True,
        )
        await _prisma_client.connect()
        logger.info("Connected to database")
    elif not _prisma_client.is_connected():
        await _prisma_client.connect()
        logger.info("Reconnected to database")
    return _prisma_client


async def close_prisma() -> None:
    global _prisma_client
    if _prisma_client and _prisma_client.is_connected():
        await _prisma_client.disconnect()
        _prisma_client = None
        logger.info("Disconnected from database")