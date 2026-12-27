import asyncio

from main import rescue


def test_boat_and_net_go_down_together_after_the_screw_stops() -> None:
    log: list[str] = []

    async def step(name: str, turns: int) -> None:
        log.append(f"{name} starts")
        for _ in range(turns):
            await asyncio.sleep(0)
        log.append(f"{name} ends")

    async def stop() -> None:
        await step("stop", 30)

    async def boat() -> None:
        await step("boat", 20)

    async def net() -> None:
        await step("net", 10)

    asyncio.run(rescue(stop, boat, net))
    assert log[:2] == ["stop starts", "stop ends"]
    assert sorted(log[2:4]) == ["boat starts", "net starts"]
    assert sorted(log[4:]) == ["boat ends", "net ends"]
