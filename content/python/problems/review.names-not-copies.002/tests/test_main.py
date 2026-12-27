from main import all_canceled


def test_the_parade_needs_the_band() -> None:
    canceled = ["stage"]
    needs = {"band": "stage", "parade": "band", "raffle": "tent"}
    assert sorted(all_canceled(canceled, needs)) == ["band", "parade", "stage"]
    assert canceled == ["stage"]


def test_nothing_needs_the_canceled_event() -> None:
    assert all_canceled(["fireworks"], {"parade": "band"}) == ["fireworks"]
