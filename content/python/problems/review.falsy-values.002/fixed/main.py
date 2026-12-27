def shelters_for(
    needs: list[str], places: dict[str, set[str]], beds: dict[str, int | None]
) -> list[str]:
    fit = places.get(needs[0], set())
    for need in needs[1:]:
        fit = fit & places.get(need, set())

    lines: list[str] = []
    for name in sorted(fit):
        left = beds[name]
        lines.append(f"{name}: {'not counted' if left is None else left}")
    return lines
