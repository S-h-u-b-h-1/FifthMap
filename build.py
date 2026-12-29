from pathlib import Path
import json
p=Path(__file__).resolve().parent
(p/'FifthMap.html').write_text((p/'page.in').read_text().replace('/*ENGINE*/',(p/'engine.js').read_text()).replace('/*DATA*/',json.dumps((p/'sample.csv').read_text())))
