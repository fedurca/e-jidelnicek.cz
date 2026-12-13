const WORD = "[^a-z0-9áčďéěíňóřšťúůýž]";

function hasWord(value, word) {
  return new RegExp(`(?:^|${WORD})${word}(?:$|${WORD})`).test(value);
}

export function childSide(...parts) {
  const value = parts.filter((part) => part != null && part !== "").join(" ").toLocaleLowerCase("cs");
  if (!value) return "";
  const nikola = hasWord(value, "nikola");
  const lily = hasWord(value, "lily");
  if (nikola && lily) return "both";
  if (nikola) return "nikola";
  if (lily) return "lily";
  return "";
}

export function kidColumns({ nikola = "", lily = "", other = "", shared = "" } = {}) {
  const nikolaBody = nikola || `<p class="school-meta">Pro Nikolu tu nic není.</p>`;
  const lilyBody = lily || `<p class="school-meta">Pro Lily tu nic není.</p>`;
  const sharedHtml = shared
    ? `<section class="kid-shared" aria-label="Společné"><h2>Společné</h2>${shared}</section>`
    : "";
  const otherHtml = other
    ? `<section class="kid kid-other" aria-label="Ostatní">${other}</section>`
    : "";
  return `${sharedHtml}<div class="kids">
    <section class="kid kid-nikola" aria-label="Nikola"><h2>Nikola</h2>${nikolaBody}</section>
    <section class="kid kid-lily" aria-label="Lily"><h2>Lily</h2>${lilyBody}</section>
  </div>${otherHtml}`;
}
