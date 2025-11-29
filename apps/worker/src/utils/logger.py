from datetime import datetime, timezone
from typing import Any


def log(message: Any) -> None:
    """Simple UTC timestamped logger."""
    timestamp = datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S')
    print(f'[{timestamp} UTC] {message}', flush=True)
