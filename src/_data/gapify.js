// Gapify's numbers for the /gapify/ page, counted from Gapify's own published lists each time the site is built,
// so they stay right as extensions and project ideas are added. If Gapify cannot be reached, the build uses the
// last numbers below instead of failing.
//
// Only "tools" is not published by Gapify: change it here when a tool is added.
const TOOLS = 11;
const LAST_KNOWN = { extensions: 164, simulator: 136, projects: 441 }; // update now and then; used only offline

const BASE = 'https://gapify.gapreelabs.com';

async function getJson(path) {
  const res = await fetch(BASE + path, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

export default async function () {
  try {
    const [catalog, projects] = await Promise.all([getJson('/extensions/catalog.json'), getJson('/extensions/projects/index.json')]);
    const extensions = catalog.extensions.length;
    const simulator = catalog.extensions.filter((e) => e.sim).length;
    const ideas = projects.projects.length;
    if (!extensions || !simulator || !ideas) throw new Error('a list came back empty');
    console.log(`[gapify] ${extensions} extensions, ${simulator} in the simulator, ${ideas} project ideas (from ${BASE})`);
    return { extensions, simulator, projects: ideas, tools: TOOLS, live: true };
  } catch (err) {
    console.warn(`[gapify] could not count from ${BASE} (${err.message}); using the last known numbers`);
    return { ...LAST_KNOWN, tools: TOOLS, live: false };
  }
}
