export interface ObstacleConfig {
  type: 'slat' | 'bumper' | 'hole';
  position: [number, number, number];
  speed?: number;
  range?: number;
}

export interface LevelConfig {
  id: number;
  name: string;
  description: string;
  startPos: [number, number, number];
  goalPos: [number, number, number];
  obstacles: ObstacleConfig[];
  hasRails: boolean;
  sensitivity: number;
}

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: "Training Ground",
    description: "Learn the basics. Side rails prevent you from falling off easily.",
    startPos: [0, 2, 8],
    goalPos: [0, 0, -8],
    hasRails: true,
    sensitivity: 0.05,
    obstacles: [
      { type: 'bumper', position: [2, 0.5, 0] },
      { type: 'bumper', position: [-2, 0.5, 0] },
    ]
  },
  {
    id: 2,
    name: "The Gauntlet",
    description: "No more training wheels. Watch the edges!",
    startPos: [0, 2, 8],
    goalPos: [0, 0, -8],
    hasRails: false,
    sensitivity: 0.08,
    obstacles: [
      { type: 'slat', position: [0, 0.5, 4], speed: 1.5, range: 2 },
      { type: 'slat', position: [0, 0.5, -4], speed: 1.5, range: 2 },
      { type: 'bumper', position: [3, 0.5, 0] },
      { type: 'bumper', position: [-3, 0.5, 0] },
    ]
  },
  {
    id: 3,
    name: "Void Runner",
    description: "The floor is full of holes. Precision is key.",
    startPos: [0, 2, 8],
    goalPos: [0, 0, -8],
    hasRails: false,
    sensitivity: 0.1,
    obstacles: [
      { type: 'hole', position: [0, 0, 2] },
      { type: 'hole', position: [3, 0, -2] },
      { type: 'hole', position: [-3, 0, -2] },
      { type: 'slat', position: [0, 0.5, 0], speed: 2, range: 3 },
      { type: 'bumper', position: [4, 0.5, 4] },
      { type: 'bumper', position: [-4, 0.5, 4] },
    ]
  }
];
