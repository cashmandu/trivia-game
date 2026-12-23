// Default colours. A scenario changes any of them under "desk": { "colors" }.

const DEFAULTS = {
  ink: '#071128', // darkest: outlines and backgrounds
  panel: '#0b2848', // question panel and subtitles
  panelLight: '#16406a', // answer buttons
  paper: '#fff1cc', // main lettering
  accent: '#48f9dc', // highlights
  amber: '#ffc532', // timer
  red: '#ff5353', // timer running out, LIVE light
  wall: '#101a2c', // the room behind the desk
  desk: '#4a3428', // desk top
  deskEdge: '#815f46',
  metal: '#2b3646', // monitor frames
};

export const themeFor = (scenario) => ({ ...DEFAULTS, ...scenario.desk?.colors });
