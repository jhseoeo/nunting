from main import all_canceled


def test_an_event_is_listed_before_the_one_it_needs() -> None:
    canceled = ["stage"]
    needs = {"awards": "dance", "dance": "music", "music": "stage", "raffle": "tent"}
    assert sorted(all_canceled(canceled, needs)) == [
        "awards",
        "dance",
        "music",
        "stage",
    ]
    assert canceled == ["stage"]


def test_two_events_are_canceled() -> None:
    needs = {"parade": "band", "band": "stage", "raffle": "tent"}
    assert sorted(all_canceled(["tent", "stage"], needs)) == [
        "band",
        "parade",
        "raffle",
        "stage",
        "tent",
    ]
