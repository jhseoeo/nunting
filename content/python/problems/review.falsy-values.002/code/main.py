def shelters_for(
    needs: list[str], places: dict[str, set[str]], beds: dict[str, int | None]
) -> list[str]:
    fit: set[str] = set()
    for need in needs:
        having = places.get(need, set())
        fit = fit & having if fit else having

    lines: list[str] = []
    for name in sorted(fit):
        left = beds[name]
        lines.append(f"{name}: {'not counted' if left is None else left}")
    return lines
