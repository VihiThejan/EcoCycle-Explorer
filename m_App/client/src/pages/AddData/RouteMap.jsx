import React, { useEffect, useRef } from 'react';

const RouteMap = ({ onRouteDraw }) => {
  const mapRef = useRef(null);
  const directionsServiceRef = useRef(null);
  const directionsRendererRef = useRef(null);

  useEffect(() => {
    // Initialize the map
    const map = new window.google.maps.Map(mapRef.current, {
      center: { lat: 6.9271, lng: 79.8612 }, // Default to Colombo, Sri Lanka
      zoom: 10,
    });

    // Initialize the directions service and renderer
    directionsServiceRef.current = new window.google.maps.DirectionsService();
    directionsRendererRef.current = new window.google.maps.DirectionsRenderer({
      map,
      suppressMarkers: true,
    });

    // Allow users to draw routes
    const drawingManager = new window.google.maps.drawing.DrawingManager({
      drawingMode: window.google.maps.drawing.OverlayType.POLYLINE,
      drawingControl: true,
      drawingControlOptions: {
        position: window.google.maps.ControlPosition.TOP_CENTER,
        drawingModes: [window.google.maps.drawing.OverlayType.POLYLINE],
      },
      polylineOptions: {
        strokeColor: '#FF0000',
        strokeOpacity: 1.0,
        strokeWeight: 2,
      },
    });

    drawingManager.setMap(map);

    // Listen for polyline completion
    window.google.maps.event.addListener(drawingManager, 'polylinecomplete', (polyline) => {
      const path = polyline.getPath().getArray();
      const coordinates = path.map((point) => ({ lat: point.lat(), lng: point.lng() }));
      onRouteDraw(coordinates); // Pass the coordinates to the parent component
    });
  }, [onRouteDraw]);

  return <div ref={mapRef} style={{ width: '100%', height: '400px' }} />;
};

export default RouteMap;