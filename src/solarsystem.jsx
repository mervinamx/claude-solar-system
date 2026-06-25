import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';

const AdvancedSolarSystem = () => {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const rendererRef = useRef(null);
  const cameraRef = useRef(null);
  const planetsRef = useRef([]);
  const labelsRef = useRef([]);
  const controlsRef = useRef({ mouseDown: false, mouseX: 0, mouseY: 0 });
  const animationRef = useRef(null);

  const [selectedPlanet, setSelectedPlanet] = useState(null);
  const [isRunning, setIsRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [cameraMode, setCameraMode] = useState('cinematic');
  const [showOrbits, setShowOrbits] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showAtmospheres, setShowAtmospheres] = useState(true);
  const [cameraTarget, setCameraTarget] = useState(new THREE.Vector3(0, 0, 0));
  const [transitionState, setTransitionState] = useState(null);

  const planetData = [
    { name: 'Mercury', distance: 25, size: 0.7, color: 0x8C7853, period: 0.24, inclination: 7, rotationSpeed: 0.004, description: 'Closest to the Sun with extreme temperature variations. No atmosphere, heavily cratered surface similar to the Moon.', moons: 0, atmosphere: 'None', temperature: '427°C day / -173°C night', discovery: 'Known since ancient times', atmColor: null, rings: false },
    { name: 'Venus', distance: 35, size: 1.0, color: 0xFFA500, period: 0.62, inclination: 3.4, rotationSpeed: -0.002, description: 'Hottest planet due to extreme greenhouse effect. Thick, toxic atmosphere with sulfuric acid clouds.', moons: 0, atmosphere: 'CO₂ 96%, N₂ 3.5%', temperature: '462°C surface', discovery: 'Known since ancient times', atmColor: 0xFFD700, rings: false },
    { name: 'Earth', distance: 50, size: 1.1, color: 0x6B93D6, period: 1.0, inclination: 0, rotationSpeed: 0.01, description: 'Our home planet - the only known world with life. Perfect conditions for liquid water and complex organisms.', moons: 1, atmosphere: 'N₂ 78%, O₂ 21%', temperature: '15°C average', discovery: 'Our home planet', atmColor: 0x87CEEB, rings: false, hasWater: true, hasClouds: true },
    { name: 'Mars', distance: 70, size: 0.8, color: 0xCD5C5C, period: 1.88, inclination: 1.9, rotationSpeed: 0.009, description: 'The Red Planet with polar ice caps and evidence of ancient water. Target for human exploration.', moons: 2, atmosphere: 'CO₂ 95%, Ar 1.9%', temperature: '-28°C average', discovery: 'Known since ancient times', atmColor: 0xDC143C, rings: false, iceCaps: true },
    { name: 'Jupiter', distance: 110, size: 4.5, color: 0xD2691E, period: 11.86, inclination: 1.3, rotationSpeed: 0.02, description: 'Largest planet and gas giant with the Great Red Spot storm. Acts as a cosmic vacuum cleaner protecting inner planets.', moons: 95, atmosphere: 'H₂ 89%, He 10%', temperature: '-108°C cloud tops', discovery: 'Known since ancient times', atmColor: 0xFFE4B5, rings: true, hasStorm: true, stormColor: 0xFF4500 },
    { name: 'Saturn', distance: 140, size: 3.8, color: 0xFAD5A5, period: 29.46, inclination: 2.5, rotationSpeed: 0.018, description: 'Famous for its spectacular ring system made of ice and rock particles. Less dense than water.', moons: 146, atmosphere: 'H₂ 96%, He 3%', temperature: '-139°C cloud tops', discovery: 'Known since ancient times', atmColor: 0xF0E68C, rings: true, hasSpectacularRings: true },
    { name: 'Uranus', distance: 170, size: 2.2, color: 0x4FD0E3, period: 84.01, inclination: 0.8, rotationSpeed: 0.012, description: 'Ice giant tilted on its side with a rotation axis of 98°. Has faint rings and methane in its atmosphere.', moons: 27, atmosphere: 'H₂ 83%, He 15%, CH₄ 2%', temperature: '-197°C cloud tops', discovery: '1781 by William Herschel', atmColor: 0x40E0D0, rings: true, axialTilt: 98 },
    { name: 'Neptune', distance: 200, size: 2.1, color: 0x4169E1, period: 164.79, inclination: 1.8, rotationSpeed: 0.011, description: 'Windiest planet with supersonic winds up to 2,100 km/h. Deep blue color from methane in atmosphere.', moons: 16, atmosphere: 'H₂ 80%, He 19%, CH₄ 1%', temperature: '-201°C cloud tops', discovery: '1846 by mathematical prediction', atmColor: 0x6495ED, rings: true, hasWinds: true },
    { name: 'Pluto', distance: 250, size: 0.4, color: 0x8C7853, period: 248.09, inclination: 17.2, rotationSpeed: 0.001, description: 'Dwarf planet in the Kuiper Belt with a heart-shaped feature. Has a complex orbital dance with its moon Charon.', moons: 5, atmosphere: 'N₂, CH₄, CO (thin)', temperature: '-229°C average', discovery: '1930 by Clyde Tombaugh', atmColor: 0xDDA0DD, rings: false, isDwarf: true },
  ];

  const createEnhancedPlanetMaterial = useCallback((data) => {
    const materials = {};
    if (data.name === 'Earth') {
      materials.surface = new THREE.MeshPhongMaterial({ color: data.color, shininess: 30, specular: 0x111111 });
      if (data.hasClouds) materials.clouds = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 });
    } else if (data.name === 'Jupiter' || data.name === 'Saturn') {
      materials.surface = new THREE.MeshPhongMaterial({ color: data.color, shininess: 100, transparent: true, opacity: 0.9 });
    } else {
      materials.surface = new THREE.MeshPhongMaterial({ color: data.color, shininess: data.atmosphere === 'None' ? 5 : 30 });
    }
    if (data.atmColor && showAtmospheres) {
      materials.atmosphere = new THREE.MeshBasicMaterial({ color: data.atmColor, transparent: true, opacity: 0.15, side: THREE.BackSide });
    }
    return materials;
  }, [showAtmospheres]);

  const createPlanetarySystem = useCallback((scene) => {
    const planets = [];
    const labels = [];

    planetData.forEach((data, index) => {
      const planetGroup = new THREE.Group();
      planetGroup.userData = { ...data, index };

      const planet = new THREE.Mesh(new THREE.SphereGeometry(data.size, 64, 64), createEnhancedPlanetMaterial(data).surface);
      planet.castShadow = true;
      planet.receiveShadow = true;
      planet.userData = { ...data, index };

      const mats = createEnhancedPlanetMaterial(data);

      if (mats.atmosphere) {
        planetGroup.add(new THREE.Mesh(new THREE.SphereGeometry(data.size * 1.05, 32, 32), mats.atmosphere));
      }
      if (mats.clouds) {
        const clouds = new THREE.Mesh(new THREE.SphereGeometry(data.size * 1.02, 32, 32), mats.clouds);
        planetGroup.add(clouds);
        planetGroup.userData.clouds = clouds;
      }
      if (data.hasStorm && data.name === 'Jupiter') {
        const storm = new THREE.Mesh(new THREE.SphereGeometry(data.size * 0.3, 16, 16), new THREE.MeshBasicMaterial({ color: data.stormColor, transparent: true, opacity: 0.8 }));
        storm.position.set(data.size * 0.7, 0, 0);
        planet.add(storm);
      }
      if (data.rings) {
        const inner = data.name === 'Saturn' ? data.size * 1.2 : data.size * 1.1;
        const outer = data.name === 'Saturn' ? data.size * 2.4 : data.size * 1.8;
        const opacity = data.name === 'Saturn' ? 0.8 : 0.3;
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(inner, outer, 64),
          new THREE.MeshPhongMaterial({ color: data.name === 'Saturn' ? 0xFFE4B5 : 0x888888, side: THREE.DoubleSide, transparent: true, opacity })
        );
        ring.rotation.x = Math.PI / 2;
        if (data.axialTilt) ring.rotation.z = (data.axialTilt * Math.PI) / 180;
        planet.add(ring);
      }
      if (data.name === 'Earth') {
        const moon = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 16), new THREE.MeshPhongMaterial({ color: 0xCCCCCC }));
        moon.position.set(3, 0, 0);
        moon.castShadow = true;
        const moonOrbit = new THREE.Group();
        moonOrbit.add(moon);
        planet.add(moonOrbit);
        planetGroup.userData.moonOrbit = moonOrbit;
      }

      planetGroup.add(planet);
      planetGroup.userData.planet = planet;

      // Orbit ring
      const orbit = new THREE.Mesh(
        new THREE.RingGeometry(data.distance - 0.2, data.distance + 0.2, 128),
        new THREE.MeshBasicMaterial({ color: 0x444444, side: THREE.DoubleSide, transparent: true, opacity: 0.3 })
      );
      orbit.rotation.x = Math.PI / 2;
      orbit.visible = showOrbits;
      scene.add(orbit);

      // Label
      const labelDiv = document.createElement('div');
      labelDiv.style.cssText = `position:absolute;background:linear-gradient(135deg,rgba(0,0,0,0.9),rgba(20,20,40,0.8));color:white;padding:6px 12px;border-radius:8px;font-size:14px;font-weight:bold;pointer-events:none;z-index:100;font-family:Arial,sans-serif;border:1px solid rgba(255,255,255,0.2);backdrop-filter:blur(10px);transform:translate(-50%,-50%);`;
      labelDiv.textContent = data.name;
      document.body.appendChild(labelDiv);
      labels.push(labelDiv);

      planetGroup.position.set(data.distance, 0, 0);
      scene.add(planetGroup);
      planets.push({ group: planetGroup, data, angle: Math.random() * Math.PI * 2, label: labelDiv, orbit });
    });

    return { planets, labels };
  }, [createEnhancedPlanetMaterial, showOrbits]);

  const handleMouseInteraction = useCallback((event) => {
    if (!cameraRef.current || !sceneRef.current) return;
    const rect = mountRef.current.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, cameraRef.current);
    const meshes = planetsRef.current.map(p => p.group.userData.planet);
    const intersects = raycaster.intersectObjects(meshes);
    if (intersects.length > 0) {
      const clicked = intersects[0].object.userData;
      setSelectedPlanet(clicked);
      setCameraMode('focus');
      const planetObj = planetsRef.current[clicked.index];
      const worldPos = new THREE.Vector3();
      planetObj.group.getWorldPosition(worldPos);
      const d = clicked.size * 4 + 15;
      setTransitionState({ startPos: cameraRef.current.position.clone(), endPos: new THREE.Vector3(worldPos.x + d, worldPos.y + d * 0.4, worldPos.z + d * 0.6), startTarget: cameraTarget.clone(), endTarget: worldPos, progress: 0, duration: 2500 });
    }
  }, [cameraTarget]);

  const updateCameraControls = useCallback((event) => {
    if (cameraMode !== 'manual' || !cameraRef.current) return;
    const controls = controlsRef.current;
    const rect = mountRef.current.getBoundingClientRect();
    const mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const mouseY = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    if (controls.mouseDown) {
      const spherical = new THREE.Spherical();
      const offset = new THREE.Vector3().subVectors(cameraRef.current.position, cameraTarget);
      spherical.setFromVector3(offset);
      spherical.theta -= (mouseX - controls.mouseX) * 2;
      spherical.phi += (mouseY - controls.mouseY) * 2;
      spherical.phi = Math.max(0.1, Math.min(Math.PI - 0.1, spherical.phi));
      offset.setFromSpherical(spherical);
      cameraRef.current.position.copy(cameraTarget).add(offset);
    }
    controls.mouseX = mouseX;
    controls.mouseY = mouseY;
  }, [cameraMode, cameraTarget]);

  const handleWheel = useCallback((event) => {
    if (!cameraRef.current) return;
    event.preventDefault();
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cameraRef.current.quaternion).multiplyScalar(event.deltaY > 0 ? 10 : -10);
    cameraRef.current.position.add(dir);
    if (cameraRef.current.position.length() < 15) cameraRef.current.position.normalize().multiplyScalar(15);
  }, []);

  useEffect(() => {
    if (!mountRef.current) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000011);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 3000);
    camera.position.set(0, 100, 300);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    mountRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    scene.add(new THREE.AmbientLight(0x404040, 0.15));
    const sunLight = new THREE.PointLight(0xFFFFFF, 4, 800);
    sunLight.castShadow = true;
    scene.add(sunLight);

    // Stars
    const sv = [], sc = [];
    for (let i = 0; i < 20000; i++) {
      sv.push((Math.random() - 0.5) * 4000, (Math.random() - 0.5) * 4000, (Math.random() - 0.5) * 4000);
      const c = new THREE.Color().setHSL(Math.random() * 0.3 + 0.5, 0.6, Math.random() * 0.5 + 0.5);
      sc.push(c.r, c.g, c.b);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sv, 3));
    starGeo.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ vertexColors: true, size: 3, sizeAttenuation: false })));

    // Sun
    const sun = new THREE.Mesh(new THREE.SphereGeometry(12, 64, 64), new THREE.MeshBasicMaterial({ color: 0xFFFF00 }));
    scene.add(sun);
    for (let i = 0; i < 3; i++) {
      scene.add(new THREE.Mesh(new THREE.SphereGeometry(14 + i * 2, 32, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(0.1, 1, 0.8 - i * 0.2), transparent: true, opacity: 0.1 - i * 0.02, side: THREE.BackSide })));
    }

    const { planets, labels } = createPlanetarySystem(scene);
    planetsRef.current = planets;
    labelsRef.current = labels;

    const onDown = (e) => { controlsRef.current.mouseDown = true; updateCameraControls(e); };
    const onUp = () => { controlsRef.current.mouseDown = false; };
    renderer.domElement.addEventListener('mousedown', onDown);
    renderer.domElement.addEventListener('mouseup', onUp);
    renderer.domElement.addEventListener('mousemove', updateCameraControls);
    renderer.domElement.addEventListener('click', handleMouseInteraction);
    renderer.domElement.addEventListener('wheel', handleWheel);
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const clock = new THREE.Clock();
    const animate = () => {
      animationRef.current = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      if (isRunning) {
        sun.rotation.y += 0.005 * speed;
        planetsRef.current.forEach((p) => {
          p.angle += (0.01 * speed) / Math.sqrt(p.data.period);
          const x = p.data.distance * Math.cos(p.angle);
          const z = p.data.distance * Math.sin(p.angle);
          const y = Math.sin(p.angle) * Math.sin(p.data.inclination * Math.PI / 180) * 4;
          p.group.position.set(x, y, z);
          if (p.group.userData.planet) p.group.userData.planet.rotation.y += p.data.rotationSpeed * speed;
          if (p.group.userData.clouds) p.group.userData.clouds.rotation.y += p.data.rotationSpeed * speed * 1.1;
          if (p.group.userData.moonOrbit) p.group.userData.moonOrbit.rotation.y += 0.05 * speed;
          if (showLabels && p.label) {
            const sp = new THREE.Vector3(x, y + p.data.size + 3, z).project(camera);
            p.label.style.left = ((sp.x * 0.5 + 0.5) * window.innerWidth) + 'px';
            p.label.style.top = ((sp.y * -0.5 + 0.5) * window.innerHeight) + 'px';
            p.label.style.display = sp.z < 1 ? 'block' : 'none';
          }
        });
      }

      if (transitionState && transitionState.progress < 1) {
        transitionState.progress += delta / (transitionState.duration / 1000);
        const t = Math.min(transitionState.progress, 1);
        const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
        camera.position.lerpVectors(transitionState.startPos, transitionState.endPos, ease);
        const nt = new THREE.Vector3().lerpVectors(transitionState.startTarget, transitionState.endTarget, ease);
        setCameraTarget(nt);
        camera.lookAt(nt);
        if (transitionState.progress >= 1) setTransitionState(null);
      } else {
        if (cameraMode === 'cinematic') {
          const t = elapsed * 0.1;
          camera.position.set(Math.cos(t) * 350, Math.sin(t * 0.5) * 50 + 80, Math.sin(t) * 350);
          camera.lookAt(0, 0, 0);
        } else if (cameraMode === 'focus' && selectedPlanet) {
          const po = planetsRef.current[selectedPlanet.index];
          if (po) { const wp = new THREE.Vector3(); po.group.getWorldPosition(wp); camera.lookAt(wp); }
        }
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationRef.current);
      labelsRef.current.forEach(l => { if (document.body.contains(l)) document.body.removeChild(l); });
      if (mountRef.current && renderer.domElement) mountRef.current.removeChild(renderer.domElement);
      renderer.dispose();
    };
  }, [isRunning, speed, cameraMode, selectedPlanet, showOrbits, showLabels, createPlanetarySystem, handleMouseInteraction, updateCameraControls, handleWheel, transitionState]);

  const resetCamera = () => {
    setCameraMode('cinematic');
    setSelectedPlanet(null);
    setTransitionState({ startPos: cameraRef.current.position.clone(), endPos: new THREE.Vector3(0, 100, 300), startTarget: cameraTarget.clone(), endTarget: new THREE.Vector3(0, 0, 0), progress: 0, duration: 2000 });
  };

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', background: '#000', overflow: 'hidden' }}>
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      {/* Header */}
      <div style={{ position: 'absolute', top: 16, left: '50%', transform: 'translateX(-50%)', textAlign: 'center', zIndex: 50 }}>
        <h1 style={{ fontSize: 32, fontWeight: 'bold', color: 'white', margin: 0 }}>🌌 Solar System Explorer</h1>
        <p style={{ color: '#aaa', fontSize: 13 }}>Click planets to explore • Scroll to zoom</p>
      </div>

      {/* Controls */}
      <div style={{ position: 'absolute', top: 16, left: 16, background: 'rgba(17,24,39,0.95)', color: 'white', padding: 16, borderRadius: 12, border: '1px solid #4b5563', minWidth: 220 }}>
        <h3 style={{ color: '#60a5fa', marginBottom: 12, fontSize: 16 }}>🎮 Controls</h3>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <button onClick={() => setIsRunning(r => !r)} style={{ padding: '6px 14px', borderRadius: 8, border: 'none', background: isRunning ? '#dc2626' : '#16a34a', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}>{isRunning ? '⏸ Pause' : '▶ Play'}</button>
          <button onClick={resetCamera} style={{ padding: '6px 14px', borderRadius: 8, border: 'none', background: '#7c3aed', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}>🏠 Reset</button>
        </div>
        <label style={{ fontSize: 13, color: '#d1d5db' }}>Speed: {speed}x</label>
        <input type="range" min="0.1" max="20" step="0.1" value={speed} onChange={e => setSpeed(parseFloat(e.target.value))} style={{ width: '100%', margin: '6px 0 10px' }} />
        <label style={{ fontSize: 13, color: '#d1d5db', display: 'block', marginBottom: 6 }}>Camera:</label>
        <select value={cameraMode} onChange={e => setCameraMode(e.target.value)} style={{ width: '100%', background: '#1f2937', color: 'white', padding: '6px 8px', borderRadius: 8, border: '1px solid #4b5563', marginBottom: 10 }}>
          <option value="cinematic">🎬 Cinematic</option>
          <option value="manual">🎮 Manual</option>
          <option value="focus">🔍 Focus</option>
        </select>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
          <label><input type="checkbox" checked={showOrbits} onChange={e => setShowOrbits(e.target.checked)} style={{ marginRight: 6 }} />🛸 Show Orbits</label>
          <label><input type="checkbox" checked={showLabels} onChange={e => setShowLabels(e.target.checked)} style={{ marginRight: 6 }} />🏷 Show Labels</label>
          <label><input type="checkbox" checked={showAtmospheres} onChange={e => setShowAtmospheres(e.target.checked)} style={{ marginRight: 6 }} />🌫 Atmospheres</label>
        </div>
      </div>

      {/* Planet Info Panel */}
      {selectedPlanet && (
        <div style={{ position: 'absolute', top: 16, right: 16, background: 'rgba(17,24,39,0.95)', color: 'white', padding: 20, borderRadius: 12, border: '1px solid #3b82f6', maxWidth: 360 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h4 style={{ color: '#60a5fa', fontSize: 22, margin: 0 }}>{selectedPlanet.name}</h4>
            <button onClick={() => setSelectedPlanet(null)} style={{ background: 'none', border: 'none', color: '#9ca3af', fontSize: 20, cursor: 'pointer' }}>✕</button>
          </div>
          <p style={{ color: '#d1d5db', fontSize: 13, lineHeight: 1.6, marginBottom: 12 }}>{selectedPlanet.description}</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {[['Orbital Period', `${selectedPlanet.period.toFixed(1)} yrs`], ['Moons', selectedPlanet.moons], ['Temperature', selectedPlanet.temperature], ['Discovery', selectedPlanet.discovery]].map(([k, v]) => (
              <div key={k} style={{ background: '#1f2937', padding: '8px 10px', borderRadius: 8 }}>
                <div style={{ color: '#93c5fd', fontSize: 11, fontWeight: 'bold' }}>{k}</div>
                <div style={{ fontSize: 13, marginTop: 2 }}>{v}</div>
              </div>
            ))}
          </div>
          <div style={{ background: '#1f2937', padding: '8px 10px', borderRadius: 8, marginTop: 8 }}>
            <div style={{ color: '#93c5fd', fontSize: 11, fontWeight: 'bold' }}>Atmosphere</div>
            <div style={{ fontSize: 13, marginTop: 2 }}>{selectedPlanet.atmosphere}</div>
          </div>
        </div>
      )}

      {/* Quick Selector */}
      <div style={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)', background: 'rgba(17,24,39,0.95)', padding: '12px 16px', borderRadius: 12, border: '1px solid #4b5563' }}>
        <div style={{ color: '#60a5fa', fontWeight: 'bold', textAlign: 'center', marginBottom: 8 }}>🚀 Quick Select</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          {planetData.map((p, i) => (
            <button key={p.name} onClick={() => {
              setSelectedPlanet(p); setCameraMode('focus');
              const po = planetsRef.current[i];
              if (po) {
                const wp = new THREE.Vector3(); po.group.getWorldPosition(wp);
                const d = p.size * 4 + 15;
                setTransitionState({ startPos: cameraRef.current.position.clone(), endPos: new THREE.Vector3(wp.x + d, wp.y + d * 0.4, wp.z + d * 0.6), startTarget: cameraTarget.clone(), endTarget: wp, progress: 0, duration: 2500 });
              }
            }} style={{ padding: '6px 10px', borderRadius: 8, border: `1px solid #${p.color.toString(16).padStart(6, '0')}60`, background: selectedPlanet?.name === p.name ? '#1d4ed8' : '#1f2937', color: 'white', cursor: 'pointer', fontSize: 12, fontWeight: 'bold', transition: 'all 0.2s' }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: `#${p.color.toString(16).padStart(6, '0')}`, margin: '0 auto 3px' }} />
              {p.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdvancedSolarSystem;