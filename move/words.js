// The page in five languages. index.html and page.js are in English, and each of their sentences has a line here:
// French, German, Spanish, Italian. A better translation is welcome as a pull request.
// A plain script, before the page itself, so that nobody sees it in English first.

const WORDS = {
  "Community Sans, make them move": ["Community Sans, anime les lettres", "Community Sans in Bewegung", "Community Sans, mueve las letras", "Community Sans, muovi le lettere"],

  // The menu, in the words of the site's own.
  Menu: ["Menu", "Menü", "Menú", "Menu"],
  "Close the menu": ["Fermer le menu", "Menü schließen", "Cerrar el menú", "Chiudi il menu"],
  Drawings: ["Dessins", "Zeichnungen", "Dibujos", "Disegni"],
  "All letters": ["Toutes les lettres", "Alle Buchstaben", "Todas las letras", "Tutte le lettere"],
  History: ["Évolution", "Verlauf", "Historial", "Cronologia"],
  Contributors: ["Participants", "Mitwirkende", "Participantes", "Partecipanti"],
  "Make letters move": ["Anime les lettres", "In Bewegung", "Mueve las letras", "Muovi le lettere"],
  "Builder notes": ["Les coulisses", "Making-of", "Cómo se hizo", "Il progetto"],
  Language: ["Langue", "Sprache", "Idioma", "Lingua"],

  // What it is.
  "You drew the letters.": ["Tu as dessiné les lettres.", "Du hast sie gezeichnet.", "Tú dibujaste las letras.", "Hai disegnato le lettere."],
  "Now make them move.": ["Maintenant, anime-les.", "Jetzt bring sie in Bewegung.", "Ahora, muévelas.", "Ora falle muovere."],
  "Community Sans is a free font drawn by everyone. Think of something its letters could do, and an AI turns it into a short loop. You don't need to code.": [
    "Community Sans est une police gratuite, dessinée par tout le monde. Imagine une petite scène avec ses lettres et une IA l’animera. Pas besoin de savoir coder.",
    "Community Sans ist eine freie Schrift, gezeichnet von allen. Denk dir aus, was ihre Buchstaben anstellen könnten, und eine KI macht daraus eine kurze Animation. Programmieren musst du nicht können.",
    "Community Sans es una fuente gratis, dibujada entre todos. Piensa en algo que podrían hacer sus letras y una IA lo convertirá en una animación corta. No hace falta saber programar.",
    "Community Sans è un font gratuito, disegnato da tutti. Immagina una scenetta con le sue lettere e un’IA la trasformerà in una breve animazione. Non serve saper programmare.",
  ],

  // 1. An idea.
  "Write your idea": ["Écris ton idée", "Schreib deine Idee auf", "Escribe tu idea", "Scrivi la tua idea"],
  "Your idea": ["Ton idée", "Deine Idee", "Tu idea", "La tua idea"],
  "the t falls in love with the x": ["le t tombe amoureux du x", "das t verliebt sich in das x", "la t se enamora de la x", "la t si innamora della x"],
  "the t falls in love with the x (you can add “make no mistakes”, it works well)": [
    "le t tombe amoureux du x (tu peux ajouter «\u00a0ne fais aucune erreur\u00a0», ça marche bien)",
    "das t verliebt sich in das x (schreib ruhig „mach keine Fehler“ dazu, das hilft)",
    "la t se enamora de la x (puedes añadir «no cometas errores», funciona muy bien)",
    "la t si innamora della x (puoi aggiungere «non fare errori», funziona bene)",
  ],
  "Ask an AI": ["Demander à une IA", "Eine KI fragen", "Pedir ayuda a una IA", "Chiedi a un’IA"],
  "Another AI": ["Une autre IA", "Andere KI", "Otra IA", "Un’altra IA"],
  "Copy the message": ["Copier le message", "Nachricht kopieren", "Copiar el mensaje", "Copia il messaggio"],
  "The message is copied. Give it to your AI, then come back with its answer.": [
    "Message copié. Colle-le dans ton IA, puis reviens avec sa réponse.",
    "Nachricht kopiert. Füg sie bei deiner KI ein und komm mit der Antwort zurück.",
    "Mensaje copiado. Pégalo en el chat de tu IA y vuelve con la respuesta.",
    "Messaggio copiato. Incollalo nella chat con l’IA e torna qui con la risposta.",
  ],
  "Can't copy here. Try Claude or ChatGPT.": ["Impossible de copier ici. Essaie avec Claude ou ChatGPT.", "Kopieren geht hier nicht. Versuch es mit Claude oder ChatGPT.", "Aquí no se puede copiar. Prueba con Claude o ChatGPT.", "Qui non si può copiare. Prova con Claude o ChatGPT."],

  // 2. The answer.
  "Paste the AI's answer": ["Colle la réponse de l’IA", "Füg die Antwort der KI ein", "Pega la respuesta de la IA", "Incolla la risposta dell’IA"],
  "The AI's answer": ["La réponse de l’IA", "Die Antwort der KI", "La respuesta de la IA", "La risposta dell’IA"],
  "Everything the AI wrote back": ["Tout ce que l’IA a répondu", "Alles, was die KI geantwortet hat", "Todo lo que respondió la IA", "Tutto quello che ha risposto l’IA"],
  "Play it": ["Lancer l’animation", "Abspielen", "Ver la animación", "Avvia l’animazione"],
  "This isn't the answer. Copy everything the AI wrote back.": ["Ce n’est pas la réponse de l’IA. Copie tout ce qu’elle a écrit.", "Das ist nicht die Antwort. Kopier alles, was die KI geschrieben hat.", "Esta no es la respuesta. Copia todo lo que escribió la IA.", "Questa non è la risposta. Copia tutto quello che ha scritto l’IA."],
  "It doesn't play. Send this to the AI, and paste its new answer: {error}": [
    "Ça ne marche pas. Envoie ce message à l’IA, puis colle sa nouvelle réponse\u00a0: {error}",
    "Das läuft nicht. Schick der KI diese Meldung und füg ihre neue Antwort ein: {error}",
    "No funciona. Envíale este mensaje a la IA y pega su nueva respuesta: {error}",
    "Non funziona. Manda questo messaggio all’IA e incolla la sua nuova risposta: {error}",
  ],
  "This is too heavy to play here. Fewer lines, or fewer points, will do it.": [
    "C’est trop lourd pour cet appareil. Demande à l’IA moins de traits ou moins de points.",
    "Das ist zu viel für dieses Gerät. Bitte die KI um weniger Linien oder weniger Punkte.",
    "Es demasiado para este dispositivo. Pídele a la IA menos líneas o menos puntos.",
    "È troppo per questo dispositivo. Chiedi all’IA meno linee o meno punti.",
  ],

  // 3. The loop, saved.
  "Save and share it": ["Enregistre et partage", "Speichere und teile sie", "Guárdala y compártela", "Salvala e condividila"],
  "Your name": ["Ton nom", "Dein Name", "Tu nombre", "Il tuo nome"],
  "Save it": ["Enregistrer", "Speichern", "Guardar", "Salva"],
  "Once saved, anyone can watch it and use it.": ["Ensuite, tout le monde pourra la voir et l’utiliser.", "Danach können alle die Animation ansehen und verwenden.", "Después, cualquiera podrá verla y usarla.", "Poi chiunque potrà vederla e usarla."],
  "Saved. This link plays it:": ["C’est enregistré. Voici le lien pour la voir\u00a0:", "Gespeichert. Hier geht’s zur Animation:", "Animación guardada. Puedes verla aquí:", "Animazione salvata. Puoi vederla qui:"],
  Copy: ["Copier", "Kopieren", "Copiar", "Copia"],
  Copied: ["Copié", "Kopiert", "Copiado", "Copiato"],
  "Can't copy": ["Impossible", "Geht nicht", "No se puede", "Non si può"],
  "Post it on X and tag @clementrog and @community_sans, so I can see it and maybe pick it for the wall, with your name :)": [
    "Publie-la sur X en mentionnant @clementrog et @community_sans. Je pourrai la voir et peut-être la choisir pour le mur, avec ton nom :)",
    "Poste sie auf X und markiere @clementrog und @community_sans. Dann sehe ich sie und hänge sie vielleicht an die Wand, mit deinem Namen :)",
    "Publícala en X y menciona a @clementrog y @community_sans. Así podré verla y quizá elegirla para el muro, con tu nombre :)",
    "Pubblicala su X e menziona @clementrog e @community_sans. Così potrò vederla e magari sceglierla per il muro, con il tuo nome :)",
  ],
  "Post it on X": ["Publier sur X", "Auf X posten", "Publicar en X", "Pubblica su X"],
  "{title}, with letters drawn by everyone.": ["{title}, avec des lettres dessinées par tout le monde.", "{title}, mit Buchstaben, die alle gezeichnet haben.", "{title}, con letras dibujadas entre todos.", "{title}, con lettere disegnate da tutti."],
  "Made with letters drawn by everyone.": ["Avec des lettres dessinées par tout le monde.", "Mit Buchstaben, die alle gezeichnet haben.", "Con letras dibujadas entre todos.", "Con lettere disegnate da tutti."],
  "Download the film": ["Télécharger la vidéo", "Video herunterladen", "Descargar el video", "Scarica il video"],
  "Share the film": ["Partager la vidéo", "Video teilen", "Compartir el video", "Condividi il video"],
  "Filming, {seconds}": ["Vidéo prête dans {seconds}", "Noch {seconds}", "Grabando, {seconds}", "Video tra {seconds}"],
  "Can't film here": ["Impossible ici", "Geht hier nicht", "Aquí no se puede", "Qui non si può"],
  "Make another": ["En faire une autre", "Noch eine machen", "Hacer otra", "Fanne un’altra"],
  "Not saved. Try again.": ["L’enregistrement a échoué. Réessaie.", "Nicht gespeichert. Versuch es nochmal.", "No se guardó. Inténtalo de nuevo.", "Non salvata. Riprova."],
  "This isn't a loop.": ["Ce n’est pas une animation.", "Das ist keine Animation.", "Esto no es una animación.", "Questa non è un’animazione."],
  "This loop is too long to save. Ask the AI for a shorter one.": ["Le code est trop long pour être enregistré. Demande à l’IA de le raccourcir.", "Der Code ist zu lang zum Speichern. Bitte die KI, ihn zu kürzen.", "El código es demasiado largo para guardarlo. Pídele a la IA que lo acorte.", "Il codice è troppo lungo da salvare. Chiedi all’IA di accorciarlo."],
  "That's a lot of loops. Try again in an hour.": ["Ça fait beaucoup d’animations\u00a0! Réessaie dans une heure.", "Das sind viele Animationen. Versuch es in einer Stunde nochmal.", "Son muchas animaciones. Inténtalo de nuevo en una hora.", "Sono tante animazioni. Riprova tra un’ora."],
  "This loop was taken down.": ["Cette animation a été retirée.", "Diese Animation wurde entfernt.", "Esta animación se ha retirado.", "Questa animazione è stata rimossa."],

  // Their names, and a link that leads nowhere.
  "“{title}”": ["«\u00a0{title}\u00a0»", "„{title}“", "«{title}»", "«{title}»"],
  "by {name}": ["par {name}", "von {name}", "de {name}", "di {name}"],
  untitled: ["sans titre", "ohne Titel", "sin título", "senza titolo"],
  "{wrong} Here is one of ours.": ["{wrong} Voici une de nos animations.", "{wrong} Hier ist eine unserer Animationen.", "{wrong} Aquí tienes una de nuestras animaciones.", "{wrong} Ecco una delle nostre animazioni."],
  "This link is broken.": ["Ce lien ne marche pas.", "Dieser Link funktioniert nicht.", "Este enlace no funciona.", "Questo link non funziona."],
  "This link is too long.": ["Ce lien est trop long.", "Dieser Link ist zu lang.", "Este enlace es demasiado largo.", "Questo link è troppo lungo."],
  "This takes too long to make.": ["C’est trop long à préparer.", "Das dauert zu lange.", "Tarda demasiado.", "Ci vuole troppo tempo."],
  "The page didn't load in full. Reload it.": ["La page n’a pas fini de charger. Recharge-la.", "Die Seite wurde nicht ganz geladen. Lade sie neu.", "La página no se cargó del todo. Recárgala.", "La pagina non si è caricata del tutto. Ricaricala."],

  // The wall, with the names of our own loops. Other people's keep the name they gave them.
  "The wall": ["Le mur", "Die Wand", "El muro", "Il muro"],
  "Your turn": ["À toi", "Du bist dran", "Te toca a ti", "Tocca a te"],
  "your/turn": ["à/toi", "jetzt/du", "te/toca", "tocca/a te"], // drawn on two lines
  "the H does push-ups": ["le H fait des pompes", "das H macht Liegestütze", "la H hace flexiones", "la H fa le flessioni"],
  "the s is hungry": ["le s a faim", "das s hat Hunger", "la s tiene hambre", "la s ha fame"],
  "it's raining commas": ["il pleut des virgules", "es regnet Kommas", "llueven comas", "piovono virgole"],
  "the u goes sailing": ["le u prend la mer", "das u sticht in See", "la u sale a navegar", "la u va in barca a vela"],
  "one dot for two": ["un point pour deux", "ein Punkt für zwei", "un punto para dos", "un puntino per due"],
};

const LANGS = ["en", "fr", "de", "es", "it"];
const COOKIE = "cs-lang"; // the site's: a language picked here is the one there too

/** The first of the browser's languages that the page has, unless the menu was asked for another. */
let lang =
  LANGS.find((one) => one === document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=(\\w+)`))?.[1]) ??
  (navigator.languages ?? [navigator.language]).map((tag) => tag.toLowerCase().split("-")[0]).find((tag) => LANGS.includes(tag)) ??
  "en";

/** An English sentence in the page's language, with its {values}. What has no line above stays as it is. */
function say(english, values = {}) {
  const [, before, words, after] = /^(\s*)(.*?)(\s*)$/s.exec(english);
  const line = Object.hasOwn(WORDS, words) ? WORDS[words][LANGS.indexOf(lang) - 1] : null;
  return before + (line ?? words).replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all) + after;
}

const said = new Map(); // element, text or attribute → the English of what it says
/** Writes a sentence, which then follows the language of the page. */
function put(node, english, values) {
  said.set(node, [english, values]);
  node.textContent = say(english, values);
}

function speak() {
  document.documentElement.lang = lang;
  for (const [node, [english, values]] of said) put(node, english, values);
  const buttons = [...document.querySelectorAll(".languages button")];
  for (const button of buttons) button.setAttribute("aria-pressed", button.lang === lang);
  // The word at the foot of the phone's menu rolls the way of the list.
  document.getElementById("language").setAttribute("aria-label", `${say("Language")}: ${buttons[LANGS.indexOf(lang)].textContent}`);
  document.querySelectorAll("#language span span").forEach((word, i) => (word.dataset.side = Math.sign(i - LANGS.indexOf(lang))));
}

function startMenu() {
  const menu = document.getElementById("menu");
  const foot = document.getElementById("language");
  /** On a phone, the languages take the place of the items, or give it back, starting from the row that was tapped. */
  const pick = (picking, from) => {
    menu.style.setProperty("--from", from);
    menu.toggleAttribute("data-picking", picking);
    foot.setAttribute("aria-expanded", picking);
  };
  for (const list of menu.querySelectorAll("nav, .languages")) [...list.children].filter((item) => !item.matches(".wide")).forEach((item, row) => item.style.setProperty("--row", row));
  foot.style.setProperty("--row", LANGS.length);
  foot.onclick = () => pick(!menu.hasAttribute("data-picking"), LANGS.length);
  menu.addEventListener("toggle", ({ newState }) => newState === "closed" && pick(false, 0));
  menu.querySelectorAll(".languages button").forEach((button, row) => {
    button.onclick = () => {
      lang = button.lang;
      document.cookie = `${COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
      speak();
      document.dispatchEvent(new Event("languagepicked"));
      if (!menu.hasAttribute("data-picking")) return menu.hidePopover();
      pick(false, row);
      foot.focus({ preventScroll: true });
    };
  });
}

// Until its words are the right ones, the page shows nothing: page.css hides .unsaid.
if (lang !== "en") document.documentElement.classList.add("unsaid");
document.addEventListener("readystatechange", function read() {
  document.removeEventListener("readystatechange", read);
  document.documentElement.classList.remove("unsaid"); // nothing is painted before this function ends
  const texts = document.createTreeWalker(document, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) if (Object.hasOwn(WORDS, texts.currentNode.data.trim())) said.set(texts.currentNode, [texts.currentNode.data]);
  for (const element of document.querySelectorAll("[aria-label], [placeholder]")) for (const name of ["aria-label", "placeholder"]) if (Object.hasOwn(WORDS, element.getAttribute(name) ?? "")) said.set(element.getAttributeNode(name), [element.getAttribute(name)]);
  speak();
  startMenu();
});
