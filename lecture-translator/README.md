# NABD Lecture Translator

Experimental browser-local English-to-Arabic PDF translation, no subscription, API key or server-side file upload. Direct HTTPS PDF URLs require cross-origin access from their hosts; otherwise users can download and select the file. All original PDF pages are kept first by default; optionally interleave translations. This is a derivative PDF, not a signed or byte-identical original. Arabic pages are rendered as high-resolution canvas PNGs (not searchable/selectable); the editable review allows corrections before downloading.

## Dependencies
- PDF.js 4.10.38 and pdf-lib 1.17.1, pinned CDN resources.
- Transformers.js 2.17.2 and [Xenova/opus-mt-en-ar](https://huggingface.co/Xenova/opus-mt-en-ar/tree/4579dadac67167186938fa6838f648b0df0e7971) (Helsinki-NLP OPUS-MT), quantized encoder and decoder, roughly 111 MB plus tokenizer/runtime. No text sent to model hosting servers. Compatible built-in Translator API is used only when already available.
- Tesseract.js 5.1.1 for English OCR, optional or invoked for pages with little selectable text.

Limitations: machine translation is a draft, and model tests show omissions are possible. Review all content; OCR can miss labels, mathematical notation, and complex diagrams. Arabic pages do not reproduce original graphical layout; originals preserve it. Browser RAM/storage and initial model download limit file size. Cancel/retry preserves completed pages in the same session, not after tab close. No claim of clinical accuracy or unlimited processing. Never use alone for clinical decisions.

Initial actual Chromium test (31 Dec 2026): two-page synthetic lecture yielded two original and two Arabic pages, with exact original pixel hashes at the original dimensions; interleaved layout also preserved both originals. OCR correctly extracted “Blood carries oxygen.” from an image-only PDF, yielded one original and one Arabic page, original rendering unchanged. Mobile/desktop layouts tested at widths 320, 390, 768 and 1440 pixels without overflow. A rejected HTTP URL was handled; public links with host CORS are supported. Translation was **not** a perfect semantic match: “The human heart pumps blood.” was shortened by the model, reinforcing that outputs are drafts.
