// May 27, 1965. Loads are transcribed in pounds, without assuming a per-hand weight.
const rows = [
  ["squat", "Weighted squat", 3, 10, 95, "Keep your feet planted and lower with control. Drive through both feet to stand."],
  ["press-1", "French press 1", 4, 6, 64, "Keep your upper arms steady. Bend at the elbows, then extend smoothly."],
  ["incline", "Incline curl", 4, 6, 35, "Rest your back against an incline bench. Curl without swinging your shoulders."],
  ["press-2", "French press 2", 4, 6, 64, "Keep your elbows steady as you extend. The sheet does not specify a different variation."],
  ["concentration", "Concentration curl", 4, 6, 35, "Sit with your upper arm braced against your inner thigh. Curl and lower slowly."],
  ["push-up", "Weighted push-up", 3, 10, "70–80", "Use a secure weighted vest for resistance. Keep your torso straight as you lower and press up."],
  ["two-hand", "Two-hand curl", 3, 8, "70–80", "Hold the bar with both palms up. Keep your elbows near your sides and avoid rocking."],
  ["stretch", "Triceps stretch", 3, 8, 3, "Keep your upper arm near your ear. Bend the elbow gently without forcing the stretch."],
  ["circle", "Dumbbell circle", 4, "INF", 16, "Keep the movement small and controlled. Avoid using momentum to swing the weight."],
  ["reverse", "Reverse curl", 4, 6, 64, "Take an overhand grip. Keep your wrists straight as you curl."],
  ["wrist-1", "Wrist curl 1", 4, "INF", 64, "Support your forearms with your hands over the edge. Move only at the wrists."],
  ["wrist-2", "Wrist curl 2", 4, "INF", 10, "Rest your forearms on a bench. Curl through a comfortable range without bouncing."],
];

export const leeWeights = rows.map(([key, name, sets, reps, pounds, cue]) => ({
  id: "lee-" + key, name, sets, reps, pounds,
  level: "Historical routine", focus: key === "squat" ? "Lower body" : "Upper body",
  equipment: "Weights", guideOnly: true, image: "/icons/lee-weights.svg",
  duration: 45, cues: cue.split(/(?<=\.) /),
  leeSession: "Weight training",
  prescription: sets + " sets × " + (reps === "INF" ? "INF (no fixed reps)" : reps + " reps") + " · " + pounds + " lb",
}));
