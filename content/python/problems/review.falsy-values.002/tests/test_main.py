from main import shelters_for

PLACES = {
    "ramp": {"City Hall", "Hill School"},
    "fridge": {"City Hall", "Hill School", "Library"},
    "pets": {"Gym"},
}
BEDS = {"City Hall": None, "Gym": 12, "Hill School": 0, "Library": 7}


def test_one_need() -> None:
    assert shelters_for(["pets"], PLACES, BEDS) == ["Gym: 12"]


def test_only_places_with_everything_are_listed() -> None:
    assert shelters_for(["ramp", "fridge"], PLACES, BEDS) == [
        "City Hall: not counted",
        "Hill School: 0",
    ]


def test_no_place_has_both() -> None:
    assert shelters_for(["fridge", "pets"], PLACES, BEDS) == []
