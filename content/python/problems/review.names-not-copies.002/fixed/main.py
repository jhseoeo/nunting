def all_canceled(canceled: list[str], needs: dict[str, str]) -> list[str]:
    out = list(canceled)
    while True:
        before = list(out)
        for event, needed in needs.items():
            if needed in out and event not in out:
                out.append(event)
        if out == before:
            return out
