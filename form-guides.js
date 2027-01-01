// Photo pairs from https://github.com/yuhonas/free-exercise-db (public domain).
// The three standalone WebP references were generated for PulseFit.
const guides = {
  "lee-squat": ["VZ90qWlfQUE", "Barbell back squat", "/form/0-0.jpg", "/form/0-1.jpg"],
  "lee-press-1": ["ANd7uB6wCVw", "Overhead French press", "/form/1-0.jpg", "/form/1-1.jpg"],
  "lee-incline": ["b4jOP-spQW8", "Incline dumbbell curl", "/form/2-0.jpg", "/form/2-1.jpg"],
  "lee-concentration": ["llD6MImgqe8", "Seated concentration curl", "/form/3-0.jpg", "/form/3-1.jpg"],
  "lee-push-up": ["jvZv8_oC6Vs", "Weighted vest push-up", "/form/4.webp"],
  "lee-two-hand": ["13qRULgY6p8", "Standing barbell curl", "/form/5-0.jpg", "/form/5-1.jpg"],
  "lee-stretch": ["2jl4M0Dnq4c", "Single-arm overhead extension", "/form/6-0.jpg", "/form/6-1.jpg"],
  "lee-circle": ["QqZvt5SsVCE", "Dumbbell circles · starting position", "/form/7.webp"],
  "lee-reverse": ["w03Z0HJRCRI", "Overhand barbell curl", "/form/8-0.jpg", "/form/8-1.jpg"],
  "lee-wrist-1": ["9sZlJZ41Lm8", "Palms-up barbell wrist curl", "/form/9-0.jpg", "/form/9-1.jpg"],
  "lee-wrist-2": ["yio7CGPjQ-8", "Palms-up dumbbell wrist curl", "/form/10-0.jpg", "/form/10-1.jpg"],
  "sit-up": ["pCX65Mtc_Kk", "Bent-knee sit-up", "/form/11-0.jpg", "/form/11-1.jpg"],
  "calf-raise": ["CtpPV2FBkG4", "Standing calf raise", "/form/12.webp"],
  "bodyweight-squat": ["dVjfUlXK93k", "Air squat"],
  "push-up": ["7NUICnha_Hk", "Standard push-up"],
};
guides["lee-press-2"] = guides["lee-press-1"];

export function withFormGuide(exercise) {
  const guide = guides[exercise.id];
  if (!guide) return exercise;
  const [videoId, example, image = exercise.image, secondImage] = guide;
  return { ...exercise, guideOnly: false, videoId, example, image, secondImage,
    generated: image.startsWith("/form/") && !secondImage };
}
