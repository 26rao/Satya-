"""Render PDF pages to PNG bytes using pypdfium2 + Pillow."""

from __future__ import annotations

import io
from pathlib import Path
import pypdfium2 as pdfium


def render_pdf_pages_png(pdf_path: Path, max_pages: int = 8, scale: float = 1.6) -> list[bytes]:
    doc = pdfium.PdfDocument(str(pdf_path))
    pages_png: list[bytes] = []
    try:
        count = min(len(doc), max_pages)
        for i in range(count):
            page = doc[i]
            bitmap = page.render(scale=scale)
            pil_img = bitmap.to_pil()
            buf = io.BytesIO()
            pil_img.save(buf, format="PNG")
            pages_png.append(buf.getvalue())
    finally:
        doc.close()
    return pages_png
