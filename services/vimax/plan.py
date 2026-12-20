"""Adapted from ViMax script2video_pipeline._group_shots_into_cameras.

Accept a locked edit in display order. Grouping cameras never reorders the cut.
"""
import json
import sys


def plan(shots, count):
    if not isinstance(shots, list) or len(shots) != count or not 1 <= count <= 75:
        raise ValueError("shot count mismatch")
    cameras = {}
    sources = set()
    for idx, shot in enumerate(shots):
        if not isinstance(shot, dict) or set(shot) != {"clip", "camera", "dialogue"}:
            raise ValueError("expected clip, camera and dialogue fields")
        source, camera = shot["clip"], shot["camera"]
        if type(source) is not int or source in sources or not 0 <= source < count:
            raise ValueError("expected unique numbered clips")
        if type(camera) is not int or not 0 <= camera < 75:
            raise ValueError("invalid camera")
        if type(shot["dialogue"]) is not bool:
            raise ValueError("expected a dialogue flag")
        sources.add(source)
        cameras.setdefault(camera, {"idx": camera, "active_shot_idxs": []})[
            "active_shot_idxs"
        ].append(idx)
    return {"shots": shots, "cameras": list(cameras.values())}


if __name__ == "__main__":
    with open("shots.json", encoding="utf-8") as source:
        json.dump(plan(json.load(source), int(sys.argv[1])), sys.stdout)
