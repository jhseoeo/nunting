import asyncio
from collections.abc import Callable, Coroutine

type Step = Callable[[], Coroutine[None, None, None]]


async def rescue(stop: Step, boat: Step, net: Step) -> None:
    await asyncio.gather(stop(), boat(), net())
