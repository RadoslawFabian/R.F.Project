const panelsRoot = document.getElementById('panelsRoot');
//THis values allow for configuration of from which distance panels are displayed, visable panel limit and size of panels.
const PANEL_SIZE = '4 4 4';
const PANEL_LIMIT = 2;
const DEFAULT_PANEL_LIFT = 1;
const GPS_LIMIT_METERS = 60;
const PANEL_RANGE_METERS = 80;

//Here us the data for different buildings
const dataForBuildings = [
  {
    id: 'a022',
    name: 'Marine Centre Wales',
    electricUse: 404643,
    gasUse: 379469,
    lat: 53.226250,
    lon: -4.160950,
    period: 'Usage:',
    panelLift: 1.8
  },
  {
    id: 'l133',
    name: 'Adeilad Deiniol',
    electricUse: 295382,
    gasUse: 403104,
    lat: 53.225698,
    lon: -4.130376,
    period: 'Usage:',
    panelLift: 1.8
  },
  {
    id: 'r209',
    name: 'Thoday Building',
    electricUse: 407043,
    gasUse: 242064,
    lat: 53.226579,
    lon: -4.130538,
    period: 'Usage:',
    panelLift: 1.8
  },
  {
    id: 'r212',
    name: 'Wheldon Building',
    electricUse: 52858,
    gasUse: 231111,
    lat: 53.226449,
    lon: -4.131871,
    period: 'Usage:',
    panelLift: 1.8
  },
  {
    id: 'r227',
    name: 'Memorial Building',
    electricUse: 119646,
    gasUse: 99415,
    lat: 53.225647,
    lon: -4.131805,
    period: 'Usage:',
    panelLift: 1.8
  },
  {
    id: 'r235',
    name: 'Environment Centre Wales',
    electricUse: 467204,
    gasUse: 406653,
    lat: 53.224968,
    lon: -4.132611,
    period: 'Usage:',
    panelLift: 1.8
  },
  {
    id: 'academi',
    name: 'Academi',
    electricUse: 80728,
    gasUse: 117343,
    lat: 53.226045,
    lon: -4.131312,
    period: 'Usage:',
    panelLift: 1.8
  },
  {
    id: 'l463',
    name: 'Alaw',
    electricUse: 347280,
    gasUse: null,
    lat: 53.225559,
    lon: -4.142272,
    period: 'Usage:',
    panelLift: 1.8
  },
  {
    id: 'pontioBuilding',
    name: 'Pontio Arts Centre',
    electricUse: 1129356,
    gasUse: 940233,
    lat: 53.227655,
    lon: -4.129838,
    period: 'Usage:',
    panelLift: 1.8
  },
  {
    id: 'l257',
    name: 'tudno Building 9-14',
    electricUse: 108496,
    gasUse: 632593,
    lat: 53.221828,
    lon: -4.130028,
    period: 'Usage:',
    panelLift: 1.8
  },
  {
    id: 'r506',
    name: 'Management Centre',
    electricUse: 433834,
    gasUse: 1406271,
    lat: 53.230476,
    lon: -4.130426,
    period: 'Usage:',
    panelLift: 1.8
  }
];

//this stores the buildings data
let campusRecords = [];

//this stores the geolocation of watch id. 
let positionWatcher = null;

//this allows to store panel in elemetns. For example(id to entity) 
const markerStore = new Map();

function angleToRadians(numberValue) {
  return (numberValue * Math.PI) / 180;
}

//this function is calculating the distacne between the two gps points
function measureLocationGap(startLat, startLon, endLat, endLon) {
  const earthRadius = 6371000;
  const latChange = angleToRadians(endLat - startLat);
  const lonChange = angleToRadians(endLon - startLon);

  const haversineValue =
    Math.sin(latChange / 2) * Math.sin(latChange / 2) +
    Math.cos(angleToRadians(startLat)) * Math.cos(angleToRadians(endLat)) *
    Math.sin(lonChange / 2) * Math.sin(lonChange / 2);

  const centralAngle = 2 * Math.atan2(Math.sqrt(haversineValue), Math.sqrt(1 - haversineValue));
  return earthRadius * centralAngle;
}

//this makes panel face the user.
if (!AFRAME.components['face-camera-yaw']) {
  AFRAME.registerComponent('face-camera-yaw', {
    tick: function () {
      const cameraEl = document.getElementById('camera');
      if (!cameraEl) return;

      const cameraVector = new AFRAME.THREE.Vector3();
      const panelVector = new AFRAME.THREE.Vector3();

      cameraEl.object3D.getWorldPosition(cameraVector);
      this.el.object3D.getWorldPosition(panelVector);

      const xGap = cameraVector.x - panelVector.x;
      const zGap = cameraVector.z - panelVector.z;
      const yRotation = Math.atan2(xGap, zGap);

      this.el.object3D.rotation.set(0, yRotation, 0);
    }
  });
}

function readPanelLift(record) {
  return typeof record.panelLift === 'number' ? record.panelLift : DEFAULT_PANEL_LIFT;
}

//This function is creating a panel for a building
function buildEnergyPanel(record) {
  const marker = document.createElement('a-entity');
  marker.setAttribute('id', `energy-card-${record.id}`);
  marker.setAttribute('gps-entity-place', `latitude: ${record.lat}; longitude: ${record.lon};`);
  marker.setAttribute('face-camera-yaw', '');
  marker.setAttribute('position', '0 0 0');
  marker.setAttribute('scale', PANEL_SIZE);
  marker.setAttribute('visible', 'false');

  const panelLift = readPanelLift(record);

  //this section is for the background of a panel
  const background = document.createElement('a-plane');
  background.setAttribute('width', '3.2');
  background.setAttribute('height', '2.1');
  background.setAttribute('position', `0 ${panelLift} 0`);
  background.setAttribute('color', '#0b3d2e');
  background.setAttribute('material', 'opacity: 0.65; transparent: true; side: double;');
  marker.appendChild(background);

  //this part is for the title of a panel
  const headingText = document.createElement('a-text');
  headingText.setAttribute('value', record.name || 'Unknown building');
  headingText.setAttribute('width', '3.0');
  headingText.setAttribute('align', 'center');
  headingText.setAttribute('color', '#ffffff');
  headingText.setAttribute('position', `0 ${panelLift + 0.72} 0.08`);
  headingText.setAttribute('wrap-count', '22');
  headingText.setAttribute('font', 'mozillavr');
  marker.appendChild(headingText);

  //This part is for the usage label on the panel
  const periodText = document.createElement('a-text');
  periodText.setAttribute('value', record.period || 'Energy Usage');
  periodText.setAttribute('width', '2.8');
  periodText.setAttribute('align', 'center');
  periodText.setAttribute('color', '#b6f5d6');
  periodText.setAttribute('position', `0 ${panelLift + 0.36} 0.08`);
  periodText.setAttribute('wrap-count', '26');
  marker.appendChild(periodText);

  //This gets the data to display on the panel
  const displayLines = [];
  //this one is for electricity 
  if (record.electricUse !== undefined && record.electricUse !== null) {
    displayLines.push(`Electricity: ${record.electricUse} kWh`);
  }
  //this one is for gas 
  if (record.gasUse !== undefined && record.gasUse !== null) {
    displayLines.push(`Gas: ${record.gasUse} kWh`);
  }

  //this displays the text element for energy values
  const energyText = document.createElement('a-text');
  energyText.setAttribute('value', displayLines.join('\n'));
  energyText.setAttribute('width', '2.8');
  energyText.setAttribute('align', 'center');
  energyText.setAttribute('color', '#eafff4'); 
  energyText.setAttribute('position', `0 ${panelLift - 0.18} 0.08`);
  energyText.setAttribute('wrap-count', '28');
  marker.appendChild(energyText);

  markerStore.set(record.id, { marker });
  return marker;
}

//this function is hiding all the panels
function hideEnergyPanels() {
  for (const { marker } of markerStore.values()) {
    marker.setAttribute('visible', 'false');
  }
}

//this function is laoding and creating the panels
function prepareEnergyPanels() {
  campusRecords = dataForBuildings;
  panelsRoot.innerHTML = '';
  markerStore.clear();

  for (const record of campusRecords) {
    panelsRoot.appendChild(buildEnergyPanel(record));
  }
}

//Thisd function is updating the panels which are visiable based on user position
function refreshEnergyPanels(position) {
  const { latitude, longitude, accuracy } = position.coords;

  if (accuracy > GPS_LIMIT_METERS) {
    hideEnergyPanels();
    return;
  }

  //This funcion is calcuating the distances to all buildings
  const orderedRecords = campusRecords
    .map((record) => ({
      record,
      gap: measureLocationGap(latitude, longitude, record.lat, record.lon)
    }))
    .sort((a, b) => a.gap - b.gap);

  let shownPanels = 0;

  //This allows to shows the closest panels to the user only
  for (const item of orderedRecords) {
    const storedMarker = markerStore.get(item.record.id);
    if (!storedMarker) continue;

    const shouldShow = item.gap <= PANEL_RANGE_METERS && shownPanels < PANEL_LIMIT;
    storedMarker.marker.setAttribute('visible', shouldShow ? 'true' : 'false');

    if (shouldShow) shownPanels += 1;
  }
}

function beginLocationTracking() {
  if (!('geolocation' in navigator)) {
    console.error('This browser does not support geolocation.');
    return;
  }

  positionWatcher = navigator.geolocation.watchPosition(
    (position) => refreshEnergyPanels(position),
    (error) => {
      console.error('GPS error:', error.message);
      hideEnergyPanels();
    },
    {
      enableHighAccuracy: true,
      maximumAge: 0,
      timeout: 20000
    }
  );
}

function launchArExperience() {
  prepareEnergyPanels();
  beginLocationTracking();
}
//this starts the app
window.addEventListener('load', launchArExperience);

//This stops the gps when leaving the page
window.addEventListener('beforeunload', () => {
  if (positionWatcher !== null) {
    navigator.geolocation.clearWatch(positionWatcher);
  }
});
