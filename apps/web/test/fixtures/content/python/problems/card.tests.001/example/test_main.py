from main import fee


def test_free_above_30() -> None:
    assert fee(40) == 0


def test_free_at_30() -> None:
    assert fee(30) == 0
