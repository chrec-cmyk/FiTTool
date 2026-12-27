# Local barcode recognition assets

These public, pinned dependencies are served from the FiTTool origin. They are loaded only when processing a barcode photo; no third-party executable CDN is permitted by the page CSP. The photo and OCR happen in the browser. The only external product request is to the Open Food Facts product-code endpoint.

- Quagga2 1.14.1 (`@ericblade/quagga2`, npm, MIT): `dist/quagga.min.js`.
- Tesseract.js 6.0.1 (`tesseract.js`, npm, Apache-2.0): browser bundle and worker (with bundled notices).
- Tesseract.js-core 6.0.0 (`tesseract.js-core`, npm, Apache-2.0): non-SIMD LSTM core JavaScript and separate WASM for wider device compatibility.
- English recognition model from `@tesseract.js-data/eng` 1.0.0, `4.0.0_best_int/eng.traineddata.gz` (Tesseract traineddata license included).

Unmodified distribution files, SHA-256:

```
f5d57c9486c06a84545cd7f367afd5c196038b23eb078fe9a67a687a06679dd0  quagga.min.js
10fff78484067759c43028a02a72d76d0b90eb17302bb23b58a9ec5410bc928b  tesseract.min.js
38645599043239c0eb6db08a6504a92dcdc292200535f3e9339cd77c4443b842  worker.min.js
48a3ee8e00924cb8c7f0cc0d099b1318fea120af56b3ee8fb3a70dd2311806c2  tesseract-core-lstm.js
220e2e87551edccb85519796a170469f8ab2a8055216789e3b8b1ada18b7bc2b  tesseract-core-lstm.wasm
45b4cb346724ac1774f1c36f42f182b887bcdb28ebe63e6fff90ac41f3fcff91  eng.traineddata.gz
```
