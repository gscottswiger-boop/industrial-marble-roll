import React, { useRef, useState, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Physics, useSphere, useBox, useCylinder } from '@react-three/cannon';
import { OrbitControls, PerspectiveCamera, Text, Float, Grid, Environment, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { GameStatus, useGameState } from '../hooks/useGameState';
import { Trophy, RefreshCcw, Play, AlertCircle, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { LEVELS, LevelConfig } from '../levels';

// --- Components ---

const Marble = ({ position, goalPos, onFall, onGoal }: { position: [number, number, number], goalPos: [number, number, number], onFall: () => void, onGoal: () => void }) => {
  const [ref, api] = useSphere(() => ({
    mass: 1,
    position,
    args: [0.4],
    allowSleep: false,
    material: { restitution: 0.5, friction: 0.2 },
  }));

  useFrame(() => {
    if (ref.current) {
      const pos = new THREE.Vector3();
      ref.current.getWorldPosition(pos);
      
      // Fall check
      if (pos.y < -5) {
        onFall();
      }

      // Goal check (distance in XZ plane)
      // We check if the marble is close to the goal center
      const dx = pos.x - goalPos[0];
      const dz = pos.z - goalPos[2];
      const distSq = dx * dx + dz * dz;
      
      // 1.5 units radius for the goal trigger (forgiving)
      if (distSq < 2.25) { 
        onGoal();
      }
    }
  });

  return (
    <mesh ref={ref as any} castShadow receiveShadow>
      <sphereGeometry args={[0.4, 32, 32]} />
      <meshPhysicalMaterial 
        color="#00f2ff" 
        emissive="#00f2ff" 
        emissiveIntensity={0.5}
        roughness={0.1} 
        metalness={0.8} 
        transmission={0.5}
        thickness={0.5}
      />
      <pointLight intensity={2} distance={5} color="#00f2ff" />
    </mesh>
  );
};

const Platform = ({ tilt, hasRails, children }: { tilt: [number, number], hasRails: boolean, children: React.ReactNode }) => {
  const [ref, api] = useBox(() => ({
    type: 'Kinematic',
    args: [10, 1, 20],
    position: [0, -0.5, 0],
    material: { restitution: 0.5, friction: 0.2 },
  }));

  // Physical Rails
  const [, leftRail] = useBox(() => ({ type: 'Kinematic', args: [0.2, 2, 20], position: [5.1, 0.5, 0] }));
  const [, rightRail] = useBox(() => ({ type: 'Kinematic', args: [0.2, 2, 20], position: [-5.1, 0.5, 0] }));
  const [, frontRail] = useBox(() => ({ type: 'Kinematic', args: [10, 2, 0.2], position: [0, 0.5, 10.1] }));
  const [, backRail] = useBox(() => ({ type: 'Kinematic', args: [10, 2, 0.2], position: [0, 0.5, -10.1] }));

  useFrame(() => {
    api.rotation.set(tilt[0], 0, tilt[1]);
    
    // Sync rails with platform rotation
    const rotation = new THREE.Euler(tilt[0], 0, tilt[1]);
    
    const syncRail = (railApi: any, offset: [number, number, number]) => {
      const pos = new THREE.Vector3(...offset);
      pos.applyEuler(rotation);
      railApi.position.set(pos.x, pos.y, pos.z);
      railApi.rotation.set(tilt[0], 0, tilt[1]);
    };

    if (hasRails) {
      syncRail(leftRail, [5.1, 0.5, 0]);
      syncRail(rightRail, [-5.1, 0.5, 0]);
      syncRail(frontRail, [0, 0.5, 10.1]);
      syncRail(backRail, [0, 0.5, -10.1]);
    } else {
      // Move rails far away if not active
      leftRail.position.set(0, -100, 0);
      rightRail.position.set(0, -100, 0);
      frontRail.position.set(0, -100, 0);
      backRail.position.set(0, -100, 0);
    }
  });

  return (
    <group ref={ref as any}>
      {/* Main Floor */}
      <mesh receiveShadow>
        <boxGeometry args={[10, 1, 20]} />
        <meshStandardMaterial 
          color="#222" 
          roughness={0.2} 
          metalness={0.9} 
        />
      </mesh>
      
      {/* Decorative Edges / Rails */}
      <mesh position={[5.1, hasRails ? 0.75 : 0.25, 0]}>
        <boxGeometry args={[0.2, hasRails ? 2 : 1, 20]} />
        <meshStandardMaterial color="#444" metalness={1} roughness={0.1} />
      </mesh>
      <mesh position={[-5.1, hasRails ? 0.75 : 0.25, 0]}>
        <boxGeometry args={[0.2, hasRails ? 2 : 1, 20]} />
        <meshStandardMaterial color="#444" metalness={1} roughness={0.1} />
      </mesh>
      <mesh position={[0, hasRails ? 0.75 : 0.25, 10.1]}>
        <boxGeometry args={[10, hasRails ? 2 : 1, 0.2]} />
        <meshStandardMaterial color="#444" metalness={1} roughness={0.1} />
      </mesh>
      <mesh position={[0, hasRails ? 0.75 : 0.25, -10.1]}>
        <boxGeometry args={[10, hasRails ? 2 : 1, 0.2]} />
        <meshStandardMaterial color="#444" metalness={1} roughness={0.1} />
      </mesh>

      {children}
    </group>
  );
};

const Slat = ({ position, speed, range, tilt }: { position: [number, number, number], speed: number, range: number, tilt: [number, number] }) => {
  const [ref, api] = useBox(() => ({
    type: 'Kinematic',
    args: [4, 0.5, 0.5],
    position,
  }));

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * speed;
    const x = Math.sin(t) * range;
    
    // Rotate position vector by tilt
    const pos = new THREE.Vector3(position[0] + x, position[1], position[2]);
    pos.applyEuler(new THREE.Euler(tilt[0], 0, tilt[1]));
    
    api.position.set(pos.x, pos.y, pos.z);
    api.rotation.set(tilt[0], 0, tilt[1]);
  });

  return (
    <mesh ref={ref as any} castShadow receiveShadow>
      <boxGeometry args={[4, 0.5, 0.5]} />
      <meshStandardMaterial color="#ffaa00" emissive="#ffaa00" emissiveIntensity={0.2} metalness={0.8} roughness={0.2} />
    </mesh>
  );
};

const Bumper = ({ position, tilt }: { position: [number, number, number], tilt: [number, number] }) => {
  const [ref, api] = useCylinder(() => ({
    type: 'Kinematic',
    args: [0.5, 0.5, 1, 16],
    position,
  }));

  useFrame(() => {
    const pos = new THREE.Vector3(...position);
    pos.applyEuler(new THREE.Euler(tilt[0], 0, tilt[1]));
    api.position.set(pos.x, pos.y, pos.z);
    api.rotation.set(tilt[0], 0, tilt[1]);
  });

  return (
    <mesh ref={ref as any} castShadow receiveShadow>
      <cylinderGeometry args={[0.5, 0.5, 1, 16]} />
      <meshStandardMaterial color="#ff0055" emissive="#ff0055" emissiveIntensity={0.5} metalness={0.9} roughness={0.1} />
      <pointLight intensity={1} distance={3} color="#ff0055" />
    </mesh>
  );
};

const Hole = ({ position }: { position: [number, number, number] }) => {
  return (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.26, 0]}>
        <ringGeometry args={[0.6, 0.8, 32]} />
        <meshBasicMaterial color="#000" />
      </mesh>
      <mesh position={[0, -0.1, 0]}>
        <cylinderGeometry args={[0.6, 0.6, 1, 32]} />
        <meshBasicMaterial color="#000" />
      </mesh>
    </group>
  );
};

const Goal = ({ position }: { position: [number, number, number] }) => {
  return (
    <group position={position} name="goal">
      <mesh receiveShadow position={[0, 0.26, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3, 3]} />
        <meshStandardMaterial color="#00ff44" emissive="#00ff44" emissiveIntensity={1} transparent opacity={0.4} />
      </mesh>
      <mesh receiveShadow position={[0, 0.27, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.4, 1.5, 32]} />
        <meshBasicMaterial color="#00ff44" />
      </mesh>
      <pointLight intensity={5} distance={5} color="#00ff44" position={[0, 1, 0]} />
    </group>
  );
};

const StartPad = ({ position }: { position: [number, number, number] }) => {
  return (
    <mesh receiveShadow position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[2, 2]} />
      <meshStandardMaterial color="#444" />
    </mesh>
  );
};

// --- Main Scene ---

export const Game = () => {
  const { state, startGame, winGame, loseGame, resetGame, nextLevel } = useGameState();
  const [tilt, setTilt] = useState<[number, number]>([0, 0]);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentLevel = useMemo(() => {
    return LEVELS.find(l => l.id === state.level) || LEVELS[0];
  }, [state.level]);

  const updateTilt = (clientX: number, clientY: number) => {
    if (state.status !== GameStatus.PLAYING) return;
    const { innerWidth, innerHeight } = window;
    const sens = currentLevel.sensitivity;
    const x = (clientX / innerWidth - 0.5) * sens * 10; 
    const z = (clientY / innerHeight - 0.5) * sens * 10;
    setTilt([z, -x]);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    updateTilt(e.clientX, e.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length > 0) {
      updateTilt(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length > 0) {
      updateTilt(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  return (
    <div 
      ref={containerRef}
      className="w-full h-screen bg-neutral-950 overflow-hidden relative touch-none select-none"
      onMouseMove={handleMouseMove}
      onTouchMove={handleTouchMove}
      onTouchStart={handleTouchStart}
    >
      <Canvas 
        shadows 
        dpr={[1, 2]} 
      >
        <color attach="background" args={['#050505']} />
        <PerspectiveCamera makeDefault position={[0, 15, 15]} fov={50} />
        <OrbitControls enableRotate={false} enablePan={false} enableZoom={false} />
        
        <Grid
          infiniteGrid
          fadeDistance={50}
          fadeStrength={5}
          cellSize={1}
          sectionSize={5}
          sectionThickness={1.5}
          sectionColor="#333"
          cellColor="#111"
          position={[0, -5, 0]}
        />

        <Environment preset="city" />
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        
        <ambientLight intensity={0.5} />
        <spotLight 
          position={[10, 20, 10]} 
          angle={0.15} 
          penumbra={1} 
          intensity={2} 
          castShadow 
          shadow-mapSize={[2048, 2048]}
        />
        
        <Physics 
          gravity={[0, -9.81, 0]} 
          allowSleep={false}
          defaultContactMaterial={{ friction: 0.1, restitution: 0.5 }}
        >
          <Platform tilt={tilt} hasRails={currentLevel.hasRails}>
            <StartPad position={currentLevel.startPos} />
            <Goal position={currentLevel.goalPos} />
            
            {/* Level Obstacles */}
            {currentLevel.obstacles.map((obs, i) => {
              if (obs.type === 'slat') {
                return <Slat key={i} position={obs.position} speed={obs.speed || 1} range={obs.range || 2} tilt={tilt} />;
              }
              if (obs.type === 'bumper') {
                return <Bumper key={i} position={obs.position} tilt={tilt} />;
              }
              if (obs.type === 'hole') {
                return <Hole key={i} position={obs.position} />;
              }
              return null;
            })}
          </Platform>

          {state.status === GameStatus.PLAYING && (
            <Marble 
              position={currentLevel.startPos} 
              goalPos={currentLevel.goalPos}
              onFall={loseGame} 
              onGoal={winGame} 
            />
          )}
        </Physics>

        {/* Background Plane */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -10, 0]} receiveShadow>
          <planeGeometry args={[100, 100]} />
          <meshStandardMaterial color="#050505" />
        </mesh>
      </Canvas>

      {/* UI Overlays */}
      <AnimatePresence>
        {state.status === GameStatus.START && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm text-white p-8 z-50"
          >
            <h1 className="text-6xl font-black tracking-tighter uppercase mb-4 italic">Marble Roll</h1>
            <div className="bg-white/10 border border-white/20 p-6 rounded-2xl mb-8 max-w-md text-center">
              <h3 className="text-cyan-400 font-mono text-xs tracking-widest uppercase mb-2">Level {currentLevel.id}: {currentLevel.name}</h3>
              <p className="text-neutral-300 text-sm">
                {currentLevel.description}
              </p>
            </div>
            <button 
              onClick={startGame}
              className="group flex items-center gap-3 bg-white text-black px-8 py-4 rounded-full font-bold text-xl hover:bg-cyan-400 transition-all active:scale-95"
            >
              <Play className="fill-current" />
              START MISSION
            </button>
          </motion.div>
        )}

        {state.status === GameStatus.WON && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-emerald-950/90 backdrop-blur-md text-white p-8 z-50"
          >
            <Trophy size={80} className="text-emerald-400 mb-6" />
            <h2 className="text-5xl font-black uppercase italic mb-2">Goal Reached</h2>
            <p className="text-emerald-200/60 mb-8 font-mono tracking-widest">MISSION ACCOMPLISHED</p>
            
            <div className="flex gap-4">
              <button 
                onClick={resetGame}
                className="flex items-center gap-3 bg-white/10 border border-white/20 text-white px-6 py-3 rounded-full font-bold hover:bg-white/20 transition-all"
              >
                <RefreshCcw size={20} />
                RESET
              </button>
              
              {state.level < LEVELS.length ? (
                <button 
                  onClick={nextLevel}
                  className="flex items-center gap-3 bg-white text-black px-8 py-4 rounded-full font-bold text-xl hover:bg-emerald-400 transition-all active:scale-95"
                >
                  NEXT LEVEL
                  <ChevronRight />
                </button>
              ) : (
                <button 
                  onClick={resetGame}
                  className="flex items-center gap-3 bg-white text-black px-8 py-4 rounded-full font-bold text-xl hover:bg-emerald-400 transition-all active:scale-95"
                >
                  PLAY AGAIN
                </button>
              )}
            </div>
          </motion.div>
        )}

        {state.status === GameStatus.LOST && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-rose-950/90 backdrop-blur-md text-white p-8 z-50"
          >
            <AlertCircle size={80} className="text-rose-400 mb-6" />
            <h2 className="text-5xl font-black uppercase italic mb-2">Marble Lost</h2>
            <p className="text-rose-200/60 mb-8 font-mono tracking-widest">CRITICAL FAILURE</p>
            <button 
              onClick={resetGame}
              className="flex items-center gap-3 bg-white text-black px-8 py-4 rounded-full font-bold text-xl hover:bg-rose-400 transition-all active:scale-95"
            >
              <RefreshCcw />
              TRY AGAIN
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HUD */}
      {state.status === GameStatus.PLAYING && (
        <div className="absolute top-8 left-8 flex flex-col gap-2 pointer-events-none">
          <div className="bg-black/40 backdrop-blur-md border border-white/10 px-4 py-2 rounded-xl">
            <p className="text-cyan-400 font-mono text-[10px] tracking-widest uppercase">Current Level</p>
            <p className="text-white font-black text-xl italic uppercase">{currentLevel.id}: {currentLevel.name}</p>
          </div>
          <div className="flex gap-4 mt-2">
            <div className="bg-white/5 border border-white/10 px-4 py-2 rounded-lg backdrop-blur-md">
              <div className="text-[10px] text-neutral-500 uppercase font-bold">Tilt X</div>
              <div className="text-white font-mono">{(tilt[0] * 100).toFixed(1)}%</div>
            </div>
            <div className="bg-white/5 border border-white/10 px-4 py-2 rounded-lg backdrop-blur-md">
              <div className="text-[10px] text-neutral-500 uppercase font-bold">Tilt Z</div>
              <div className="text-white font-mono">{(tilt[1] * 100).toFixed(1)}%</div>
            </div>
          </div>
        </div>
      )}

      {/* Instructions Overlay */}
      {state.status === GameStatus.PLAYING && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-neutral-500 font-mono text-[10px] uppercase tracking-[0.5em] pointer-events-none text-center">
          Move mouse or drag to tilt platform
        </div>
      )}
    </div>
  );
};
