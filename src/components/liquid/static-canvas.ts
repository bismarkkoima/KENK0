/** Shared by every canvas here: each draws one still picture. */
export const STATIC_CANVAS = {
  // The same color range as ordinary views, so glass and plain colors match.
  colorSpace: 'srgb',
  // Browsers allow about 16 live drawing contexts per page; free each one once it has drawn.
  __destroyWebGLContextAfterRender: true,
} as const;
