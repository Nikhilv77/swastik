// The server and build hook must agree on the exact, fingerprinted filenames.
export function editorialWidths(width) {
  return [...new Set([480, 800, 1200, 1440, width].filter(size => size <= width))];
}

export function editorialFile(src, width, format) {
  return src.replace(/\.png$/, `-${width}.${format}`);
}
