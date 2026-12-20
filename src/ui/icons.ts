export type IconName =
  | 'arrow'
  | 'back'
  | 'bolt'
  | 'character'
  | 'check'
  | 'coin'
  | 'distance'
  | 'home'
  | 'level'
  | 'lock'
  | 'magnet'
  | 'missions'
  | 'music'
  | 'play'
  | 'pause'
  | 'profile'
  | 'settings'
  | 'shield'
  | 'shop'
  | 'sound';

const paths: Record<IconName, string> = {
  arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  back: '<path d="m15 18-6-6 6-6"/><path d="M20 12H9"/>',
  bolt: '<path d="m13 2-3 8h6l-5 12 1-9H7l6-11Z"/>',
  character: '<circle cx="12" cy="8" r="3.3"/><path d="M5.2 20a6.8 6.8 0 0 1 13.6 0"/><path d="m8 13 4 2 4-2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M15 8.5c-.6-.7-1.6-1-2.8-1-1.5 0-2.6.7-2.6 1.8 0 2.8 5.2 1.2 5.2 4.1 0 1.1-1.1 2-2.8 2-1.2 0-2.4-.4-3.1-1.2"/><path d="M12 5.7v12.6"/>',
  distance: '<path d="M4 19 9 5l5 14 2-6 4 6"/><path d="M3 21h18"/>',
  home: '<path d="m3.5 10 8.5-7 8.5 7"/><path d="M5.5 9.5V21h13V9.5"/><path d="M9.5 21v-7h5v7"/>',
  level: '<path d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9L12 3Z"/>',
  lock: '<rect x="4.5" y="10" width="15" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14v3"/>',
  magnet: '<path d="M7 3v7a5 5 0 0 0 10 0V3"/><path d="M7 3H3v7a9 9 0 0 0 18 0V3h-4"/><path d="M3 7h4M17 7h4"/>',
  missions: '<path d="M8 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3"/><rect x="8" y="3" width="8" height="4" rx="1"/><path d="m8 13 2 2 5-5"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  play: '<path d="m8 5 12 7-12 7V5Z"/>',
  pause: '<path d="M9 5v14M15 5v14"/>',
  profile: '<circle cx="12" cy="8" r="3.5"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a1.7 1.7 0 1 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 1 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 1 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 1 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 1 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a1.7 1.7 0 1 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 1 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 1 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z"/>',
  shield: '<path d="M12 3 19 6v5c0 4.7-2.9 8.4-7 10-4.1-1.6-7-5.3-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/>',
  shop: '<path d="M4 8h16l-1.2 12H5.2L4 8Z"/><path d="M8.5 9V6a3.5 3.5 0 0 1 7 0v3"/><path d="M9 13h6"/>',
  sound: '<path d="M4 10v4h4l5 4V6l-5 4H4Z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M18.5 6.5a9 9 0 0 1 0 11"/>',
};

export function icon(name: IconName, className = ''): string {
  return `<svg class="ui-icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}
