"""Package the unaltered Chong Xi font for range-based delivery. Python 3.10+."""
import gzip
import hashlib
from pathlib import Path
import sys
from zipfile import ZipFile

SOURCE = 'https://xiaoxue.iis.sinica.edu.tw/chongxi/files/chongxi_seal.zip'
DIGEST = 'b5f52fe62e84b2b18ff4b586d9838d157e05925eca847ecd48c915ba4dcd735a'
BLOCK = 768 * 1024
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / ('docs' if (ROOT / 'docs/index.html').exists() else 'dist') / 'art/chongxi'


def verify(data):
    if hashlib.sha256(data).hexdigest() != DIGEST:
        raise ValueError('Expected the original Academia Sinica file, v1.00')


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == '--unpack':
        original = b''.join(gzip.decompress(p.read_bytes()) for p in sorted(OUT.glob('*.bin')))
        verify(original)
        Path(sys.argv[2]).write_bytes(original)
    elif len(sys.argv) == 2:
        with ZipFile(sys.argv[1]) as archive:
            font = archive.read('chongxi_seal.otf')
        verify(font)
        OUT.mkdir(parents=True, exist_ok=True)
        for start in range(0, len(font), BLOCK):
            # Fixed byte boundaries, independent of font tables and glyphs.
            part = gzip.compress(font[start:start + BLOCK], compresslevel=9, mtime=0)
            (OUT / f'{start // BLOCK:02}.bin').write_bytes(part)
        verify(b''.join(gzip.decompress(p.read_bytes()) for p in sorted(OUT.glob('*.bin'))))
    else:
        sys.exit('Provide chongxi_seal.zip from ' + SOURCE + ' or --unpack output.otf')
