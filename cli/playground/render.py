"""Embed the locally compiled demo in the single-file offline preview."""
from base64 import b64encode
from pathlib import Path
from sys import argv

if len(argv) != 3:
    raise SystemExit('uso: python3 render.py demo.wasm index.html')
template = Path(__file__).with_name('index.template.html').read_text(encoding='utf-8')
module = Path(argv[1]).read_bytes()
if not module.startswith(b'\x00asm\x01\x00\x00\x00'):
    raise SystemExit('se esperaba un módulo WebAssembly v1')
Path(argv[2]).write_text(template.replace('__BRAKVO_WASM__', b64encode(module).decode('ascii')), encoding='utf-8')
