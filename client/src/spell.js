import nspell from "nspell";

let ready;
export async function spelling(text) {
  ready ??= Promise.all(
    ["aff", "dic"].map(async (ext) => {
      const r = await fetch("/language/en." + ext);
      if (!r.ok) throw Error();
      return r.text();
    }),
  )
    .then(([aff, dic]) => nspell(aff, dic))
    .catch((e) => {
      ready = null;
      throw e;
    });
  const checker = await ready,
    seen = new Set(),
    results = [];
  for (const word of text.match(/\b[a-z]{4,20}\b/g) || []) {
    if (
      seen.has(word) ||
      checker.correct(word) ||
      /^(postgres|javascript|reactjs|typescript|nodejs|frontend|backend|figma|github|mongodb|postgresql|django|kubernetes|agile|gmail|linkedin|devops|html|tailwind|resume)$/.test(
        word,
      )
    )
      continue;
    seen.add(word);
    results.push({ word, suggestions: checker.suggest(word).slice(0, 3) });
    if (results.length >= 10) break;
  }
  return results;
}
