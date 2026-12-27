from main import shelters_for

PLACES = {
    "ramp": {"City Hall"},
    "fridge": {"Library"},
    "pets": {"Gym"},
}
BEDS: dict[str, int | None] = {"City Hall": 3, "Gym": 12, "Library": 7}


def test_nothing_fits_before_the_last_need() -> None:
    assert shelters_for(["ramp", "fridge", "pets"], PLACES, BEDS) == []


def test_no_place_has_the_first_need() -> None:
    assert shelters_for(["generator", "pets"], PLACES, BEDS) == []
