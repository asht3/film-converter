// Film type profiles - these can be expanded later
const filmProfiles = {
  // Generic Color Negative (C-41 process)
  color_negative: {
    name: 'Generic Color Negative',
    description: 'Standard C-41 process color negative film',
    matrix: [
      [1.8, -0.2, -0.1],  // Red channel
      [0.1, 1.6, -0.3],   // Green channel  
      [-0.2, -0.1, 1.7]   // Blue channel
    ],
    baseDensity: 0.5,
    orangeMask: true
  },
  
  // Generic Black & White
  bw: {
    name: 'Black & White Negative',
    description: 'Standard black and white negative film',
    matrix: [
      [1.0, 0.0, 0.0],
      [0.0, 1.0, 0.0],
      [0.0, 0.0, 1.0]
    ],
    baseDensity: 0.3,
    orangeMask: false
  },
  
  // Slide film (E-6 process) - already positive, just needs adjustment
  slide: {
    name: 'Slide Film',
    description: 'E-6 process slide film (already positive)',
    matrix: [
      [1.2, -0.1, -0.05],
      [0.05, 1.15, -0.1],
      [-0.1, -0.05, 1.25]
    ],
    baseDensity: 0.2,
    orangeMask: false
  }
};

exports.getProfile = (filmType) => {
  const profile = filmProfiles[filmType];
  if (!profile) {
    // Default to color negative if unknown
    return filmProfiles.color_negative;
  }
  return profile;
};

exports.getAllProfiles = () => {
  return Object.keys(filmProfiles).map(key => ({
    id: key,
    ...filmProfiles[key]
  }));
};