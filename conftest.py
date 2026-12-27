"""让 pytest 能直接 import examples 目录下的模块。"""

import sys
from pathlib import Path

_ROOT = Path(__file__).parent
for _d in (_ROOT / "examples", _ROOT / "exercises" / "solutions"):
    if str(_d) not in sys.path:
        sys.path.insert(0, str(_d))
