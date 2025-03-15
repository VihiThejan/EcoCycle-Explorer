export const checkProximity = (curLoc, locations, threshold = 0.0005) => {
    for (let loc of locations) {
      const latDiff = Math.abs(curLoc.latitude - loc.latitude);
      const lngDiff = Math.abs(curLoc.longitude - loc.longitude);
      
      if (latDiff <= threshold && lngDiff <= threshold) {
        return loc;
      }
    }
    return null;
  };
  