# data-loader.js

Fetches same-origin manifest/frame data. HTTP failures propagate to the visible
viewer status. Detects gzip bytes and decodes with the browser's DecompressionStream;
already-decoded responses pass through. Returns exact ArrayBuffer contents, never
rounds fields, and does not store data persistently. No dependencies or external APIs.
