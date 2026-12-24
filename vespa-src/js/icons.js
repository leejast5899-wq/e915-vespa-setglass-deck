// Inline SVG icons shared by app.js and the build-time templates. One stroke weight, round joins.
const svg = (body, size = 20, sw = 1.9) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const SPEAKER = '<path d="M11 5 6.5 9H3v6h3.5L11 19z"/>';

export const ICON_SOUND_ON = svg(`${SPEAKER}<path d="M15.3 8.7a4.7 4.7 0 0 1 0 6.6"/><path d="M18.4 5.6a9 9 0 0 1 0 12.8"/>`);
export const ICON_SOUND_OFF = svg(`${SPEAKER}<path d="m22 9.5-5 5m0-5 5 5"/>`);
export const ICON_GARAGE = svg('<path d="M3 21V9.5L12 4l9 5.5V21"/><path d="M7 21v-8h10v8M7 17h10"/>');
export const ICON_CAMERA = svg('<path d="M21 18.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5V9a1.5 1.5 0 0 1 1.5-1.5H8L9.8 5h4.4L16 7.5h3.5A1.5 1.5 0 0 1 21 9z"/><circle cx="12" cy="13.3" r="3.6"/>');
export const ICON_QR = svg('<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1"/><path d="M14 14h2.6v2.6M20.5 14v0M20.5 17.4v3.1h-3.4M14 20.5v0"/>');
export const ICON_RIDE = svg('<circle cx="6" cy="17" r="3"/><circle cx="18.2" cy="17" r="3"/><path d="M9 17h4.6l1.8-9.5M12.6 5.2h3l3 8.9M3.2 12.2c1.6-1.7 5.4-1.9 7.6.3"/>');
export const ICON_EXPLODE = svg('<path d="M12 9.2 16 11.5 12 13.8 8 11.5z"/><path d="M12 2.5v3.2m0 0L10.4 4m1.6 1.7L13.6 4M12 21.5v-4m0 0-1.6 1.7m1.6-1.7 1.6 1.7M3.4 16.2l3.2-1.8M20.6 16.2l-3.2-1.8M3.4 7.2l3.2 1.8M20.6 7.2l-3.2 1.8"/>');
export const ICON_REV = svg('<path d="M4.2 17.5a8.7 8.7 0 1 1 15.6 0"/><path d="m12 13.5 4-4.6"/><circle cx="12" cy="13.5" r="1.4" fill="currentColor" stroke="none"/>');
export const ICON_SHUFFLE = svg('<path d="M16 3.5h4.5V8M4 20 20.3 3.7M20.5 16v4.5H16M15 15l5.4 5.4M4 4l5 5"/>');
export const ICON_VIEW = svg('<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><circle cx="12" cy="12" r="3.2"/>');
export const ICON_SHOW = svg('<rect x="3" y="6" width="12.5" height="12" rx="2"/><path d="m15.5 10.6 5.5-3v8.8l-5.5-3z"/>');
export const ICON_AR = svg('<path d="m12 3.5 7.4 4.2v8.6L12 20.5l-7.4-4.2V7.7z"/><path d="M4.8 7.8 12 12l7.2-4.2M12 12v8.3"/>');
export const ICON_CLOSE = svg('<path d="M18 6 6 18M6 6l12 12"/>', 18, 2.2);
export const ICON_CHECK = svg('<path d="m5 12.5 4.6 4.6L19.5 7"/>', 14, 3);
export const ICON_SHARE = svg('<path d="M12 15V3.5m0 0L8 7.3m4-3.8 4 3.8"/><path d="M5 11.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7.5"/>');
export const ICON_DOWNLOAD = svg('<path d="M12 3.5V15m0 0 4-3.8M12 15l-4-3.8"/><path d="M4.5 18.5v0A1.9 1.9 0 0 0 6.4 20.4h11.2a1.9 1.9 0 0 0 1.9-1.9"/>');
export const ICON_LINK = svg('<path d="M10 13.6a4.6 4.6 0 0 0 7 .5l2.6-2.6a4.6 4.6 0 0 0-6.5-6.5l-1.5 1.5"/><path d="M14 10.4a4.6 4.6 0 0 0-7-.5l-2.6 2.6a4.6 4.6 0 0 0 6.5 6.5l1.5-1.5"/>');
export const ICON_RESET = svg('<path d="M3.5 12a8.5 8.5 0 1 0 2.7-6.2"/><path d="M3.5 3.8v4.6h4.6"/>');
export const ICON_SAVE = svg('<path d="M6 3.5h12v17l-6-4.2-6 4.2z"/>');
export const ICON_TRASH = svg('<path d="M4 6.5h16M9.5 6.5V4h5v2.5M6.3 6.5l.9 14h9.6l.9-14M10 10.5v6M14 10.5v6"/>', 18);
export const ICON_SPIN = svg('<path d="M20.5 12a8.5 3.6 0 1 1-3.4-2.9"/><path d="m20.6 6.2-3.2 3 3.6 1.6"/>');
export const ICON_LEFT = svg('<path d="m14.5 5-7 7 7 7"/>', 28, 2.6);
export const ICON_RIGHT = svg('<path d="m9.5 5 7 7-7 7"/>', 28, 2.6);
export const ICON_HEART = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 20.6S3.2 15 3.2 8.9A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.8 2.5C20.8 15 12 20.6 12 20.6z"/></svg>';
