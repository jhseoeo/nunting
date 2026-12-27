import asyncio

from main import rescue


def test_every_step_is_done() -> None:
    done: list[str] = []

    async def stop() -> None:
        done.append("stop")

    async def boat() -> None:
        done.append("boat")

    async def net() -> None:
        done.append("net")

    asyncio.run(rescue(stop, boat, net))
    assert sorted(done) == ["boat", "net", "stop"]
