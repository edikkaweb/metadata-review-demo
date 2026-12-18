// The reviewer owns the judgement. Only check the presence of the chosen text.
export function checkEntry(title, source, claim, choice, quote, entries) {
  if (!claim || !title.includes(claim)) return "claim";
  if (entries.some((entry) => entry.claim === claim)) return "duplicate";
  if (!["supports", "contradicts", "unknown"].includes(choice)) return "choice";
  if (choice !== "unknown" && (!quote || !source.includes(quote))) return "quote";
  return "";
}

export function initReview(lang) {
  const by = (id) => document.getElementById("mr-" + id);
  const t = (fr, en) => lang === "en" ? en : fr;
  const picks = by("picks"), answer = by("explain"), reaction = by("reaction");
  picks.hidden = false;
  picks.addEventListener("click", (event) => {
    const button = event.target.closest("[data-mr-pick]");
    if (!button) return;
    for (const other of picks.children)
      other.setAttribute("aria-pressed", String(other === button));
    reaction.textContent = [
      t("L’audit est payant. Le devis est gratuit et envoyé sous 24 h.", "There is a fee for the audit. The free quote is sent within 24 hours."),
      t("Exact. C’est le devis qui est gratuit et envoyé sous 24 h.", "Correct. The quote is free and sent within 24 hours."),
      t("Seulement le devis. La page ne donne aucun délai pour l’audit payant.", "Only the quote. The page gives no delivery time for the paid audit."),
    ][button.dataset.mrPick];
    answer.open = true;
    if (reaction.getBoundingClientRect().bottom > innerHeight - 36) {
      picks.scrollIntoView({block:"center", behavior:document.documentElement.hasAttribute("data-motion-allowed") ? "smooth" : "instant"});
    }
  });

  const title = by("own-title"), source = by("own-source");
  const claim = by("claim"), quote = by("quote"), choice = by("judgement");
  const demo = by("demo"), erase = by("erase"), save = by("save");
  const status = by("status"), warning = by("warning"), list = by("items");
  const entries = [];
  const sampleTitle = by("sample").textContent.replaceAll("\u00a0"," ");
  const sampleSource = by("original").textContent.replaceAll("\u00a0"," ");
  let download;
  function clearWarning() {
    warning.textContent = "";
    by("personal").querySelectorAll('[aria-invalid="true"]').forEach((el) => {
      el.removeAttribute("aria-invalid");
      el.removeAttribute("aria-errormessage");
    });
  }
  function warn(input, message) {
    input.setAttribute("aria-invalid","true");
    input.setAttribute("aria-errormessage",warning.id);
    warning.textContent = message;
    input.focus();
  }
  function dirty() {
    clearWarning();
    status.textContent = "";
    demo.hidden = Boolean(title.value || source.value);
    erase.hidden = !demo.hidden;
  }
  function toggleQuote() {
    quote.required = ["supports","contradicts"].includes(choice.value);
    by("quote-box").hidden = !quote.required;
    if (!quote.required) quote.value = "";
  }
  function resetEntry() {
    claim.value = quote.value = choice.value = "";
    toggleQuote();
    clearWarning();
  }
  function setReview(active) {
    title.readOnly = source.readOnly = active;
    by("begin").hidden = active;
    by("building").hidden = !active;
    by("shortcuts").hidden = !(active && title.value === sampleTitle);
    resetEntry();
    dirty();
  }
  function report() {
    if (download) URL.revokeObjectURL(download);
    download = null;
    save.removeAttribute("href");
    save.removeAttribute("download");
    list.replaceChildren();
    by("report").hidden = entries.length === 0;
    if (!entries.length) {
      by("conclusion").textContent = "";
      return;
    }
    const text = [
      t("Fiche de relecture manuelle · Edikka", "Manual title review · Edikka"),
      t("Titre", "Title"), title.value, t("Extrait","Excerpt"), source.value,
    ];
    for (const [i, entry] of entries.entries()) {
      const row = document.createElement("li"), heading = document.createElement("strong");
      const action = document.createElement("button"), passage = document.createElement("p");
      heading.textContent = entry.claim + " · " + entry.label;
      passage.textContent = entry.quote || t("Aucune preuve dans cet extrait.", "No evidence in this excerpt.");
      text.push(String(i+1) + ". " + heading.textContent, passage.textContent);
      action.type = "button";
      action.className = "secondary";
      action.textContent = t("Retirer","Remove");
      action.setAttribute("aria-label", action.textContent + " · " + entry.claim);
      action.addEventListener("click", () => {
        entries.splice(i,1);
        report();
        status.textContent = t("Décision retirée.", "Decision removed.");
        (list.children[Math.min(i,entries.length-1)]?.querySelector("button") || claim).focus();
      });
      row.append(heading,passage,action);
      list.append(row);
    }
    const conflict = entries.some((entry)=>entry.choice === "contradicts");
    const unknown = entries.some((entry)=>entry.choice === "unknown");
    const conclusion = [
      conflict && t("Corrigez les promesses contredites.", "Revise any contradicted claims."),
      unknown && t("Justifiez ou retirez les promesses sans preuve.", "Find evidence for unsupported claims or remove them."),
      !conflict && !unknown && t("Vous avez jugé les passages retenus étayés. Reste-t-il une promesse à vérifier ?", "You marked your selections as supported. Are there other claims to check?"),
    ].filter(Boolean).join(" ");
    by("conclusion").textContent = conclusion;
    text.push(conclusion, t("Relecture partielle. Aucune validation automatique.", "Partial review. No automatic approval."));
    download = URL.createObjectURL(new Blob([text.join("\n\n")+"\n"],{type:"text/plain;charset=utf-8"}));
    save.download = save.dataset.file;
    save.href = download;
  }
  by("personal").addEventListener("input",dirty);
  demo.addEventListener("click", () => {
    title.value = sampleTitle;
    source.value = sampleSource;
    dirty();
    by("begin").focus();
  });
  for (const word of by("sample").querySelectorAll("mark")) {
    const shortcut = document.createElement("button");
    shortcut.type = "button";
    shortcut.className = "secondary";
    shortcut.textContent = word.textContent.replaceAll("\u00a0"," ");
    shortcut.addEventListener("click", () => {
      resetEntry();
      claim.value = shortcut.textContent;
      status.textContent = t("Promesse retenue : ", "Selected claim: ") + claim.value;
      choice.focus();
    });
    by("shortcuts").append(shortcut);
  }
  choice.addEventListener("change",toggleQuote);
  for (const [field,target] of [[title,claim],[source,quote]]) {
    field.addEventListener("select",()=>{
      if (!field.readOnly || (target === quote && !quote.required)) return;
      const selection = field.value.slice(field.selectionStart,field.selectionEnd).trim();
      if (selection) {
        target.value = selection;
        clearWarning();
        status.textContent = target === quote ? t("Passage repris.", "Passage inserted.") : t("Promesse reprise.", "Claim inserted.");
      }
    });
  }
  by("begin").addEventListener("click",()=>{
    if (!title.value.trim()) return warn(title,t("Saisissez le titre à relire.", "Enter a title to review."));
    if (!source.value.trim()) return warn(source,t("Ajoutez un extrait de la page.", "Enter an excerpt from the page."));
    setReview(true);
    by("entry").focus();
  });
  by("revise").addEventListener("click",()=>{
    entries.length = 0;
    report();
    setReview(false);
    status.textContent = t("Les décisions sont effacées pour la nouvelle relecture.", "Decisions cleared for a new review.");
    title.focus();
  });
  by("add").addEventListener("click",()=>{
    clearWarning();
    const words = claim.value.trim(), sentence = quote.value.trim(), kind = choice.value;
    switch(checkEntry(title.value,source.value,words,kind,sentence,entries)){
      case "claim": return warn(claim,t("Reprenez les mots exacts du titre, avec les mêmes majuscules.", "Use the exact words and capitalisation from the title."));
      case "duplicate": return warn(claim,t("Cette promesse figure déjà dans la fiche. Retirez-la avant de la remplacer.", "This claim is already listed. Remove it before replacing it."));
      case "choice": return warn(choice,t("Indiquez ce que dit l’extrait.", "Choose what the excerpt says."));
      case "quote": return warn(quote,t("Reprenez un passage exact de l’extrait.", "Use an exact quote from the excerpt."));
    }
    entries.push({claim:words, choice:kind, label:choice.selectedOptions[0].textContent, quote:kind === "unknown" ? "" : sentence});
    report();
    resetEntry();
    status.textContent = t("Décision ajoutée à votre fiche.", "Decision added to your sheet.");
    const added = list.lastElementChild.querySelector("strong");
    added.tabIndex = -1;
    added.focus();
  });
  by("more").addEventListener("click",()=>by("entry").focus());
  erase.addEventListener("click",()=>{
    entries.length = 0;
    title.value = source.value = "";
    report();
    setReview(false);
    status.textContent = t("Fiche effacée.", "Sheet cleared.");
    title.focus();
  });
  by("paper").hidden = true;
  by("personal").hidden = false;
  setReview(false);
}
