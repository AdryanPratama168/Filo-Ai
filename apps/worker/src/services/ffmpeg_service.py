import subprocess
import os

def cut_clip(input_path: str, output_path: str, start: int, end: int):
    duration = end - start
    cmd = [
        "ffmpeg",
        "-y",
        "-ss", str(start),
        "-i", input_path,
        "-t", str(duration),
        "-c", "copy",
        output_path,
    ]
    subprocess.run(cmd, check=True)
