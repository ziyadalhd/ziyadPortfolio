/** The journey in order. Scene settings live beside each stop; text comes from the dictionary. */
export type StopKind =
  | "start"
  | "earth"
  | "station"
  | "bayn"
  | "tahani"
  | "wasl"
  | "irtiwa"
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
  /** Ground colour of the page that rises from this world. */
  land?: string;
  position: [number, number, number];
  /** Distance the camera keeps from the subject. */
  distance: number;
  /** Camera height above the subject; the world fills the lower frame. */
  rise: number;
  pose: Pose;
  /** The astronaut fills the frame, as at both ends of the journey. */
  close?: boolean;
};

export const stops: Stop[] = [
  {
    kind: "start",
    id: "start",
    color: "#ff7d1f",
    position: [0, 7.6, 3],
    distance: 12,
    rise: 0,
    close: true,
    pose: { x: 0, y: -2.12, z: -3.9, turn: -0.12, lean: 0.02 },
  },
  {
    kind: "earth",
    id: "about",
    color: "#5cb0ff",
    land: "#0a2f74",
    position: [0, 0, 0],
    distance: 12,
    rise: 1.4,
    pose: { x: 0, y: -1.75, z: -8.2, turn: 2.75, lean: 0.2, nod: 0.4 },
  },
  {
    kind: "station",
    id: "experience",
    color: "#7fd0ff",
    land: "#0b3b52",
    position: [34, 6, -90],
    distance: 17,
    rise: 2.6,
    pose: { x: 0, y: -2.35, z: -8.6, turn: -0.35, lean: 0.06 },
  },
  {
    kind: "bayn",
    slug: "bayn",
    id: "s4",
    color: "#b98aff",
    land: "#32196b",
    position: [-26, -4, -180],
    distance: 9.5,
    rise: 4.3,
    pose: { x: 0, y: -1.5, z: -8.7, turn: 0.25, lean: 0 },
  },
  {
    kind: "tahani",
    slug: "wedding-greetings",
    id: "tahani",
    color: "#ff7f9b",
    land: "#6b1238",
    position: [30, 8, -270],
    distance: 9.5,
    rise: 4.55,
    pose: { x: 0, y: -1.5, z: -8.7, turn: -0.25, lean: 0 },
  },
  {
    kind: "wasl",
    slug: "wasl",
    id: "wasl",
    color: "#ffb04d",
    land: "#6a3206",
    position: [-30, -2, -360],
    distance: 9.5,
    rise: 4.25,
    pose: { x: 0, y: -1.5, z: -8.7, turn: 0.25, lean: 0 },
  },
  {
    kind: "irtiwa",
    slug: "h2o-calm",
    id: "irtiwa",
    color: "#35dcf2",
    land: "#054653",
    position: [24, 6, -450],
    distance: 9.5,
    rise: 4.55,
    pose: { x: 0, y: -1.5, z: -8.7, turn: -0.25, lean: 0 },
  },
  {
    kind: "home",
    id: "twin",
    color: "#ff7d1f",
    position: [8, 2, -550],
    distance: 12,
    rise: 0,
    close: true,
    pose: { x: 0, y: -2.12, z: -3.9, turn: 0.12, lean: 0.02 },
  },
];
