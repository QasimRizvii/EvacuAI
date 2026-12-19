from pathlib import Path
import csv

for f in sorted(Path("runs").rglob("results.csv")):
    try:
        with f.open("r", encoding="utf-8-sig", newline="") as file:
            reader = csv.DictReader(file)
            rows = list(reader)

        print("\n" + "=" * 75)
        print(f)

        if not rows:
            print("No training rows found.")
            continue

        print("Epochs recorded:", len(rows))

        def val(row, key):
            try:
                return float(row[key])
            except (KeyError, TypeError, ValueError):
                return None

        mask_map = "metrics/mAP50-95(M)"
        mask50 = "metrics/mAP50(M)"
        precision = "metrics/precision(M)"
        recall = "metrics/recall(M)"

        available = [r for r in rows if val(r, mask_map) is not None]
        if available:
            best = max(available, key=lambda r: val(r, mask_map))
            print("Best mask mAP50-95:", round(val(best, mask_map) * 100, 2), "%")
            print("Best epoch:", best.get("epoch"))

        available50 = [r for r in rows if val(r, mask50) is not None]
        if available50:
            best50 = max(available50, key=lambda r: val(r, mask50))
            print("Best mask mAP50:", round(val(best50, mask50) * 100, 2), "%")

        last = rows[-1]
        print("Last epoch:", last.get("epoch"))

        for key, label in [
            (mask_map, "Last mask mAP50-95"),
            (mask50, "Last mask mAP50"),
            (precision, "Last mask precision"),
            (recall, "Last mask recall"),
        ]:
            v = val(last, key)
            if v is not None:
                print(f"{label}: {v * 100:.2f}%")

    except Exception as e:
        print("\nCould not read:", f)
        print(e)
