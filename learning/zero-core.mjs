/* NABD ZERO: public pack definitions and device-only practice transfer. No account data. */
export const PRACTICE_KEY = 'nabd-learning-practice-v1';
export const BACKUP_SCHEMA = 'nabd-zero-practice/v1';
export const PACKS = Object.freeze({
  learning: {
    cache: 'nabd-learning-public-v14',
    scope: './',
    assets: ['./','./index.html','./zero.html','./zero.css','./zero.mjs','./zero-core.mjs','./styles.css','./visuals.css','./knowledge.css','./app.mjs','./crisis-tracks.mjs','./crisis-evidence.html','./crisis-evidence.mjs','./crisis-observations.json','./knowledge-data.mjs','./knowledge-atlas.mjs','./medical-visuals.mjs','./anatomy-lightbox.mjs','./heart-studio.mjs','./heart-webgl.mjs','./heart-simulator.mjs','./tutor-format.mjs','./core.mjs','./content.mjs','./icon.svg','./manifest.webmanifest','./nexus-lab.html','./nexus-lab.css','./nexus-lab.mjs','./nexus-core.mjs','./medical-dna.mjs','./medical-dna-core.mjs','./medical-dna-gallery.mjs']
  },
  atlas: {
    cache: 'nabd-atlas-foundation-v16-deep-labs',
    scope: '../atlas/',
    assets: ["./","./index.html","./heart-lab.html","./deep-labs.html","./deep-labs.css","./deep-labs.mjs","./deep-labs-core.mjs","./advanced-labs.html","./advanced-labs.mjs","./advanced-core.mjs","./frontier-lab.html","./frontier-lab.mjs","./frontier-core.mjs","./local-ai.html","./local-ai.mjs","./local-ai-worker.mjs","./clinical-hub.html","./visual-audio.mjs","./visual-data.mjs","./visual-art.mjs","./visual-studio.html","./visual-studio.css","./visual-studio.mjs","./visual-media-data.mjs","./visual-media.mjs","./visual-hd.mjs","./media-hd/asthma-ar.webp","./media-hd/asthma-en.webp","./media-hd/heart.webp","./media-hd/diffusion.webp","./media-hd/blood.webp","./media-hd/neuron.webp","./media-hd/neuron-photo.webp","./audio/lesson-asthma-ar.mp3","./audio/lesson-asthma-en.mp3","./audio/lesson-heart-ar.mp3","./audio/lesson-heart-en.mp3","./audio/lesson-diffusion-ar.mp3","./audio/lesson-diffusion-en.mp3","./audio/lesson-blood-ar.mp3","./audio/lesson-blood-en.mp3","./audio/lesson-neuron-ar.mp3","./audio/lesson-neuron-en.mp3","./hospital-3d.html","./genesis-fhir-example.json","./hospital-3d.css","./hospital-3d.mjs","./styles.css","./clinical-hub.css","./app.mjs","./clinical-hub.mjs","./clinical-cases.mjs","./clinical-authoring.mjs","./cases-critical.mjs","./cases-general.mjs","./cases-specialist.mjs","./cases-injury.mjs","./clinical-engine.mjs","./scenario-data.mjs","./manifest.webmanifest","./icon.svg","./sw.js","./images/hero.webp","./images/emergency.webp","./images/pediatrics.webp","./images/simulation.webp"]
  }
});
export function readiness(expected, present) {
  const available = new Set(present);
  const missing = expected.filter(file => !available.has(file));
  return { ready: missing.length === 0, saved: expected.length - missing.length,
    total: expected.length, missing };
}
function plainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
export function cleanPractice(catalog, value, strict = false) {
  if (!plainObject(value)) throw Error('Invalid practice data');
  const allowed = new Map(catalog.map(lesson => [lesson.id, lesson.quiz.length]));
  const clean = Object.create(null);
  for (const [id, progress] of Object.entries(value)) {
    if (!allowed.has(id) || !plainObject(progress) ||
      (progress.score === undefined && progress.completed === undefined) ||
      (progress.completed !== undefined && typeof progress.completed !== 'boolean') ||
      (progress.score !== undefined && (!Number.isInteger(progress.score) || progress.score < 0 || progress.score > allowed.get(id)))) {
      if (strict) throw Error('Invalid lesson record');
      continue;
    }
    clean[id] = {completed: progress.completed === true};
    if (progress.score !== undefined) clean[id].score = progress.score;
  }
  return clean;
}
export function createBackup(catalog, progress, date = new Date()) {
  const lessons = cleanPractice(catalog, progress);
  return JSON.stringify({schema: BACKUP_SCHEMA, exportedAt: date.toISOString(), lessons}, null, 2);
}
export function mergeBackup(catalog, existing, json) {
  if (typeof json !== 'string' || json.length > 65536) throw Error('Backup too large or invalid');
  const data = JSON.parse(json);
  if (!plainObject(data) || data.schema !== BACKUP_SCHEMA || !plainObject(data.lessons)) throw Error('Unknown backup format');
  const imported = cleanPractice(catalog, data.lessons, true);
  const current = cleanPractice(catalog, existing);
  for (const [id, row] of Object.entries(imported)) {
    const merged = current[id] ?? {completed: false};
    merged.completed ||= row.completed;
    if (row.score !== undefined) merged.score = Math.max(merged.score ?? 0, row.score);
    current[id] = merged;
  }
  return {progress:current, imported: Object.keys(imported).length};
}
