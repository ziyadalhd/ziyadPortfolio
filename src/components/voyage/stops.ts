/** The journey in order. Scene settings live beside each stop; text comes from the dictionary. */
export type StopKind =
  | "start"
  | "earth"
  | "station"
  | "bayn"
  | "tahani"
  | "wasl"
  | "irtiwa"
  | "skills"
  | "home";

/** Where the astronaut floats at a stop, in camera space (metres). */
type Pose = {
  x: number;
  y: number;
  z: number;
  turn: number;
  lean: number;
  /** Head tilt towards what lies below. */
  nod?: number;
};

export type Stop = {
  kind: StopKind;
  /** Project slug, when the stop presents a project. */
  slug?: string;
  /** Section anchor. */
  id: string;
  color: string;
  position: [number, number, number];
  /** Distance the camera keeps from the subject. */
  distance: number;
  pose: Pose;
  /** The astronaut fills the middle and the words stand above. */
  centred?: boolean;
};

export const stops: Stop[] = [
  {
    kind: "start",
    id: "start",
    color: "#ff7d1f",
    position: [0, 7.6, 3],
    distance: 12,
    centred: true,
    pose: { x: 0, y: -2.12, z: -3.9, turn: -0.12, lean: 0.02 },
  },
  {
    kind: "earth",
    id: "about",
    color: "#3f9bff",
    position: [0, 0, 0],
    distance: 12,
    pose: { x: 0.15, y: -0.75, z: -7, turn: 2.55, lean: 0.24, nod: 0.42 },
  },
  {
    kind: "station",
    id: "experience",
    color: "#35b6ff",
    position: [34, 6, -90],
    distance: 13,
    pose: { x: 1.15, y: -2.1, z: -7.4, turn: -0.75, lean: 0.12 },
  },
  {
    kind: "bayn",
    slug: "bayn",
    id: "s4",
    color: "#a870ff",
    position: [-26, -4, -180],
    distance: 15,
    pose: { x: -1.35, y: -2.35, z: -8.2, turn: 0.55, lean: 0.1 },
  },
  {
    kind: "tahani",
    slug: "wedding-greetings",
    id: "tahani",
    color: "#ff5277",
    position: [30, 8, -270],
    distance: 14,
    pose: { x: 1.3, y: -2.3, z: -8, turn: -0.7, lean: 0.1 },
  },
  {
    kind: "wasl",
    slug: "wasl",
    id: "wasl",
    color: "#ffa02e",
    position: [-30, -2, -360],
    distance: 15,
    pose: { x: -1.2, y: -2.3, z: -8, turn: 0.6, lean: 0.12 },
  },
  {
    kind: "irtiwa",
    slug: "h2o-calm",
    id: "irtiwa",
    color: "#1fd6f0",
    position: [24, 6, -450],
    distance: 13.5,
    pose: { x: 1.3, y: -2.25, z: -7.8, turn: -0.65, lean: 0.1 },
  },
  {
    kind: "skills",
    id: "skills",
    color: "#7aa8ff",
    position: [-18, 0, -540],
    distance: 13,
    pose: { x: 0.1, y: -2.3, z: -8.2, turn: 0.15, lean: 0.05 },
  },
  {
    kind: "home",
    id: "twin",
    color: "#ff7d1f",
    position: [8, 2, -640],
    distance: 12,
    centred: true,
    pose: { x: 0, y: -2.12, z: -3.9, turn: 0.12, lean: 0.02 },
  },
];
