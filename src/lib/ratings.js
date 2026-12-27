// Chicago Historic Resources Survey color ratings, as defined by the City:
// https://webapps1.chicago.gov/landmarksweb/web/historicsurvey.htm

export const RATINGS = {
  Red: {
    color: '#d93025',
    label: 'Significant to Chicago or beyond',
    meaning: 'potentially significant to Chicago, Illinois, or the nation',
    notable: true,
  },
  Orange: {
    color: '#ef8a17',
    label: 'Significant to the community',
    meaning: 'potentially significant to its surrounding community',
    notable: true,
  },
  Yellow: {
    color: '#e5b80b',
    label: 'Contributing',
    meaning: 'a relatively unaltered pre-1940 building that is part of a concentration of significant buildings',
  },
  'Yellow-Green': {
    color: '#a3b52a',
    label: 'Contributing, sided',
    meaning: 'a pre-1940 building in a concentration of significant buildings, covered in artificial siding at the time of the survey',
  },
  Green: {
    color: '#2f9e5b',
    label: 'Slightly altered',
    meaning: 'a pre-1940 building slightly altered from its original condition',
  },
  Purple: {
    color: '#8b5cf6',
    label: 'Extensively altered',
    meaning: 'a pre-1940 building extensively altered from its original condition',
  },
  Blue: {
    color: '#3b82f6',
    label: 'Built after 1940',
    meaning: 'built after 1940, too recent to evaluate at the time of the survey',
  },
};

export const LANDMARK_COLOR = { light: '#1e293b', dark: '#e2e8f0' };
export const NATIONAL_REGISTER_COLOR = '#8a94a3';

/** Marker / dot color for a building (landmarks without a survey rating adapt to the theme). */
export const markerColor = (b, dark = false) =>
  RATINGS[b.chrsColor]?.color ?? (b.landmarkId ? LANDMARK_COLOR[dark ? 'dark' : 'light'] : NATIONAL_REGISTER_COLOR);

/** Landmarks, National Register listings, and Red/Orange survey buildings. */
export const isNotable = (b) => Boolean(b.landmarkId || b.nationalRegister || RATINGS[b.chrsColor]?.notable);
