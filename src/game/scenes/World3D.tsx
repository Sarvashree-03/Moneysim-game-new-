import { useRef, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PointerLockControls, Sky, Stars, Text, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { BankBuilding, OfficeBuilding, HospitalBuilding, ApartmentBuilding, MallBuilding, UniversityBuilding, RealEstateBuilding } from './Buildings';
import { Traffic, Pedestrians, StreetProps } from './LivingCity';

const BUILDINGS = [
  { id: 'bank', color: '#ffffff', position: [-30, 0, -30], size: [20, 20, 20], label: 'CITY BANK', textureMap: '/textures/bank.png' },
  { id: 'office', color: '#d1d5db', position: [-30, 0, 30], size: [20, 40, 20], label: 'CORPORATE HQ', textureMap: '/textures/office.png', rotation: [0, Math.PI, 0] },
  { id: 'apartment', color: '#f59e0b', position: [30, 0, 30], size: [20, 30, 20], label: 'LUXURY APARTMENTS', textureMap: '/textures/apartment.png', rotation: [0, Math.PI, 0] },
  { id: 'hospital', color: '#f8fafc', position: [30, 0, -30], size: [24, 15, 20], label: 'CITY HOSPITAL', textureMap: '/textures/hospital.png' },
  { id: 'mall', color: '#8b5cf6', position: [0, 0, 50], size: [40, 12, 20], label: 'THE MALL', textureMap: '/textures/apartment.png', rotation: [0, Math.PI, 0] },
  { id: 'university', color: '#e5e7eb', position: [60, 0, -30], size: [25, 20, 20], label: 'CITY UNIVERSITY' },
  { id: 'realestate', color: '#0284c7', position: [60, 0, 30], size: [20, 16, 20], label: 'REAL ESTATE', rotation: [0, Math.PI, 0] },
];

const RECEPTIONISTS: Record<string, { name: string, color: string }> = {
  bank: { name: 'BANK TELLER', color: '#10b981' },
  office: { name: 'HR MANAGER', color: '#3b82f6' },
  hospital: { name: 'DOCTOR', color: '#ef4444' },
  apartment: { name: 'LANDLORD', color: '#f59e0b' },
  mall: { name: 'STORE CLERK', color: '#a855f7' },
  university: { name: 'ADVISOR', color: '#6b7280' },
  realestate: { name: 'BROKER', color: '#0ea5e9' }
};

const MOVEMENT_SPEED = 20;

function PlayerController({ onInteract, onHover, isPaused }: any) {
  const { camera } = useThree();
  const keys = useRef<{ [key: string]: boolean }>({});
  const bobbingTime = useRef(0);
  const lastHover = useRef<string | null>(null);
  const initialized = useRef(false);
  
  useEffect(() => {
    if (!initialized.current) {
      camera.position.set(0, 2, 0);
      initialized.current = true;
    }
  }, [camera]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { keys.current[e.code] = true; };
    const handleKeyUp = (e: KeyboardEvent) => { keys.current[e.code] = false; };
    
    const handleKeySpace = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isPaused) {
        let nearest = null;
        let minDist = 8;
        BUILDINGS.forEach((b: any) => {
          const isRotated = !!b.rotation;
          const deskX = b.position[0];
          const localZ = b.size[2] / 2 - 4;
          const deskZ = b.position[2] + (isRotated ? -localZ : localZ);
          const dist = Math.hypot(camera.position.x - deskX, camera.position.z - deskZ);
          if (dist < minDist) {
            nearest = b.id;
            minDist = dist;
          }
        });
        if (nearest) {
          document.exitPointerLock();
          onInteract(nearest);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('keydown', handleKeySpace);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('keydown', handleKeySpace);
    };
  }, [camera, onInteract, isPaused]);

  useFrame((_, delta) => {
    if (isPaused) return;

    const dir = new THREE.Vector3();
    const right = new THREE.Vector3();
    camera.getWorldDirection(dir);
    dir.y = 0;
    dir.normalize();
    right.crossVectors(camera.up, dir).normalize();

    let isMoving = false;

    if (keys.current['KeyW'] || keys.current['ArrowUp']) { camera.position.addScaledVector(dir, MOVEMENT_SPEED * delta); isMoving = true; }
    if (keys.current['KeyS'] || keys.current['ArrowDown']) { camera.position.addScaledVector(dir, -MOVEMENT_SPEED * delta); isMoving = true; }
    if (keys.current['KeyA'] || keys.current['ArrowLeft']) { camera.position.addScaledVector(right, MOVEMENT_SPEED * delta); isMoving = true; }
    if (keys.current['KeyD'] || keys.current['ArrowRight']) { camera.position.addScaledVector(right, -MOVEMENT_SPEED * delta); isMoving = true; }
    
    // Overworld Bounds
    if (camera.position.x > 95) camera.position.x = 95;
    if (camera.position.x < -95) camera.position.x = -95;
    if (camera.position.z > 95) camera.position.z = 95;
    if (camera.position.z < -95) camera.position.z = -95;
    
    if (isMoving) {
      bobbingTime.current += delta * 12;
      camera.position.y = 2 + Math.sin(bobbingTime.current) * 0.15;
    } else {
      bobbingTime.current = 0;
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, 2, 0.1);
    }

    // Interaction Prompt Detection
    let nearest: any = null;
    let minDist = 8;
    BUILDINGS.forEach((b: any) => {
      const isRotated = !!b.rotation;
      const deskX = b.position[0];
      const localZ = b.size[2] / 2 - 4;
      const deskZ = b.position[2] + (isRotated ? -localZ : localZ);
      const dist = Math.hypot(camera.position.x - deskX, camera.position.z - deskZ);
      if (dist < minDist) {
        nearest = b;
        minDist = dist;
      }
    });

    const currentHover = nearest ? nearest.label : null;
    if (currentHover !== lastHover.current) {
      lastHover.current = currentHover;
      if (onHover) onHover(currentHover);
    }
  });

  return null;
}

function Companion() {
  const { camera } = useThree();
  const companionRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (!companionRef.current) return;
    
    const target = camera.position.clone();
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    dir.y = 0;
    dir.normalize();
    
    const right = new THREE.Vector3();
    right.crossVectors(camera.up, dir).normalize();
    
    target.addScaledVector(dir, -3);
    target.addScaledVector(right, -2);
    target.y += Math.sin(state.clock.elapsedTime * 2) * 0.2;

    companionRef.current.position.lerp(target, 0.05);
    companionRef.current.lookAt(camera.position);
  });

  return (
    <mesh ref={companionRef}>
      <sphereGeometry args={[0.4, 32, 32]} />
      <meshStandardMaterial color="#4a90e2" emissive="#2a5c92" emissiveIntensity={0.8} />
      <pointLight color="#4a90e2" intensity={2} distance={10} />
    </mesh>
  );
}

function Trees() {
  const treeCount = 100;
  
  const positions = useMemo(() => {
    const pos = [];
    for (let i = 0; i < treeCount; i++) {
      let x = (Math.random() - 0.5) * 180;
      let z = (Math.random() - 0.5) * 180;
      let inBuilding = BUILDINGS.some(b => Math.abs(x - b.position[0]) < 20 && Math.abs(z - b.position[2]) < 20);
      if (Math.abs(x) < 15 || Math.abs(z) < 15) inBuilding = true;
      if (!inBuilding) pos.push([x, 0, z]);
    }
    return pos;
  }, []);

  return (
    <>
      {positions.map((p, i) => (
        <group key={i} position={p as any}>
          <mesh position={[0, 2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.5, 0.7, 4, 8]} />
            <meshStandardMaterial color="#5c4033" roughness={0.9} />
          </mesh>
          <mesh position={[0, 5, 0]} castShadow receiveShadow>
            <sphereGeometry args={[3, 16, 16]} />
            <meshStandardMaterial color="#2e8b57" roughness={0.8} />
          </mesh>
          <mesh position={[1.5, 4.5, 1]} castShadow receiveShadow>
            <sphereGeometry args={[2, 16, 16]} />
            <meshStandardMaterial color="#3cb371" roughness={0.8} />
          </mesh>
          <mesh position={[-1.5, 4.5, -1]} castShadow receiveShadow>
            <sphereGeometry args={[2, 16, 16]} />
            <meshStandardMaterial color="#2e8b57" roughness={0.8} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function Rain() {
  const count = 3000;
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  
  const particles = useMemo(() => {
    const temp = [];
    for (let i = 0; i < count; i++) {
      temp.push({
        x: (Math.random() - 0.5) * 200,
        y: Math.random() * 100,
        z: (Math.random() - 0.5) * 200,
        speed: 10 + Math.random() * 5
      });
    }
    return temp;
  }, []);

  useFrame((_, delta) => {
    if (!mesh.current) return;
    particles.forEach((p, i) => {
      p.y -= p.speed * delta * 5;
      if (p.y < 0) p.y = 100;
      dummy.position.set(p.x, p.y, p.z);
      p.x -= delta * 5;
      if (p.x < -100) p.x = 100;
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[null as any, null as any, count]}>
      <boxGeometry args={[0.05, 1, 0.05]} />
      <meshBasicMaterial color="#aaccff" transparent opacity={0.4} />
    </instancedMesh>
  );
}

function Environment({ isNight, isRaining }: { isNight: boolean, isRaining: boolean }) {
  const [grass] = useTexture(['/textures/grass.png']);

  const textures = useMemo(() => {
    grass.wrapS = THREE.RepeatWrapping;
    grass.wrapT = THREE.RepeatWrapping;
    grass.repeat.set(20, 20);
    return { grass };
  }, [grass]);

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0, 0]}>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial map={textures.grass} roughness={0.8} metalness={0.1} />
      </mesh>
      
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0.05, 0]}>
        <planeGeometry args={[200, 20]} />
        <meshStandardMaterial color="#333333" roughness={isRaining ? 0.2 : 0.9} metalness={isRaining ? 0.8 : 0} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0.05, 0]}>
        <planeGeometry args={[20, 200]} />
        <meshStandardMaterial color="#333333" roughness={isRaining ? 0.2 : 0.9} metalness={isRaining ? 0.8 : 0} />
      </mesh>
      
      {BUILDINGS.map(b => {
        const rec = RECEPTIONISTS[b.id] || { name: 'RECEPTIONIST', color: '#fff' };
        const w = b.size[0];
        const h = b.size[1];
        const d = b.size[2];

        let CustomBuilding = null;
        if (b.id === 'bank') CustomBuilding = BankBuilding;
        if (b.id === 'office') CustomBuilding = OfficeBuilding;
        if (b.id === 'hospital') CustomBuilding = HospitalBuilding;
        if (b.id === 'apartment') CustomBuilding = ApartmentBuilding;
        if (b.id === 'mall') CustomBuilding = MallBuilding;
        if (b.id === 'university') CustomBuilding = UniversityBuilding;
        if (b.id === 'realestate') CustomBuilding = RealEstateBuilding;

        return (
          <group key={b.id} position={b.position as any} rotation={(b as any).rotation as any || [0, 0, 0]}>
            {CustomBuilding && <CustomBuilding isNight={isNight} w={w} h={h} d={d} />}

            {/* Front Facade Signage */}
            <Text 
              position={[0, 10, d / 2 + 0.1]} 
              fontSize={3} 
              color="white"
              anchorX="center"
              anchorY="middle"
              outlineWidth={0.2}
              outlineColor="#000"
            >
              {b.label}
            </Text>

            {/* Reception Desk */}
            <mesh position={[0, 1.5, d / 2 - 4]} castShadow receiveShadow>
              <boxGeometry args={[6, 3, 2]} />
              <meshStandardMaterial color="#333" roughness={0.7} />
            </mesh>
            
            {/* The Character */}
            <group position={[0, 3, d / 2 - 5]}>
              <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.8, 0.8, 1, 16]} />
                <meshStandardMaterial color={rec.color} />
              </mesh>
              <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
                <sphereGeometry args={[0.6, 16, 16]} />
                <meshStandardMaterial color="#ffccaa" />
              </mesh>
              <Text position={[0, 3, 0]} fontSize={0.8} color={rec.color} outlineWidth={0.1} outlineColor="#000">
                {rec.name}
              </Text>
              <Text position={[0, 2.3, 0]} fontSize={0.4} color="yellow" outlineWidth={0.05} outlineColor="#000">
                [SPACE TO TALK]
              </Text>
              <Text position={[0, 4.5, 0]} fontSize={0.35} color="#e2e8f0" maxWidth={6} textAlign="center" outlineWidth={0.08} outlineColor="#000">
                {b.id === 'bank' ? `"The market has been volatile this week."` : 
                 b.id === 'office' ? `"Management is reviewing promotions."` :
                 b.id === 'apartment' ? `"Rent goes up next month, be prepared."` :
                 b.id === 'mall' ? `"Treat yourself! You only live once."` :
                 b.id === 'hospital' ? `"Health is wealth. Don't skip meals."` : 
                 b.id === 'university' ? `"Knowledge is power. Keep learning."` :
                 b.id === 'realestate' ? `"Real estate is the safest long-term bet."` : ''}
              </Text>
            </group>
          </group>
        );
      })}
      
      {/* Living City Components */}
      <Traffic />
      <Pedestrians />
      <StreetProps isNight={isNight} />
      
      <Trees />
    </>
  );
}

interface World3DProps {
  onInteract: (zone: string) => void;
  onHover?: (label: string | null) => void;
  isPaused: boolean;
  energy?: number;
  day?: number;
}

export const World3D: React.FC<World3DProps> = ({ onInteract, onHover, isPaused, energy = 100, day = 1 }) => {
  const isNight = energy <= 30;
  const isSunset = energy > 30 && energy <= 60;
  const isRaining = day % 3 === 0;
  
  const sunPos: [number, number, number] = isNight ? [0, -100, 0] : isSunset ? [100, 10, 100] : [100, 50, 100];
  const ambientIntensity = isNight ? 0.2 : isSunset ? 0.4 : isRaining ? 0.4 : 0.6;
  const dirLightIntensity = isNight ? 0.0 : isSunset ? 0.8 : isRaining ? 0.5 : 1.5;
  const skyColor = isNight ? '#050510' : isSunset ? '#fd5e53' : isRaining ? '#5a6b7c' : '#87CEEB';

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'absolute', top: 0, left: 0, zIndex: 0, backgroundColor: skyColor }}>
      <Canvas shadows camera={{ fov: 75 }}>
        {!isNight && !isRaining && <Sky sunPosition={sunPos} turbidity={isSunset ? 10 : 0.1} rayleigh={isSunset ? 3 : 0.1} />}
        {(isNight || isSunset) && !isRaining && <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />}
        {isRaining && !isNight && <Sky sunPosition={sunPos} turbidity={20} rayleigh={5} mieCoefficient={0.1} />}
        {isRaining && <Rain />}
        
        <ambientLight intensity={ambientIntensity} />
        {!isNight && (
          <directionalLight 
            position={sunPos} 
            intensity={dirLightIntensity} 
            castShadow 
            shadow-mapSize={[2048, 2048]} 
            shadow-camera-left={-100} 
            shadow-camera-right={100} 
            shadow-camera-top={100} 
            shadow-camera-bottom={-100} 
          />
        )}
        
        {isNight && (
          // Add some fake street lighting overall if night
          <pointLight position={[0, 20, 0]} intensity={0.5} color="#aaaaff" distance={150} />
        )}
        
        <Environment isNight={isNight} isRaining={isRaining} />
        <Companion />
        <PlayerController onInteract={onInteract} onHover={onHover} isPaused={isPaused} />
        {!isPaused && <PointerLockControls makeDefault />}
      </Canvas>
      
      {!isPaused && (
        <div style={{
          position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
          color: 'rgba(255, 255, 255, 0.5)', pointerEvents: 'none', fontSize: '24px', fontWeight: 'lighter'
        }}>
          +
        </div>
      )}
      
      {!isPaused && (
        <div style={{
          position: 'absolute', bottom: '20px', left: '50%', transform: 'translateX(-50%)',
          color: 'white', backgroundColor: 'rgba(0,0,0,0.5)', padding: '10px 20px', borderRadius: '20px',
          fontFamily: 'Inter, sans-serif', fontSize: '14px', pointerEvents: 'none'
        }}>
          WASD to Move | Mouse to Look | Click screen to Lock Mouse | SPACE to Interact
        </div>
      )}
    </div>
  );
}
