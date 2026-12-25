// The player's own words, in each language a reel can be in: what its buttons say and what
// it says before Play is pressed, and (APP_WORDS) what the player in a chat says while a reel
// is being recorded. A reel's own words are written in its language by whoever made it; these
// are the few around it. Data only. English is what everything falls back to. The other
// languages were written without anyone who speaks them reading them over.

/**
 * The words of the player itself. The Sound key says what a press does: soundOff while the sound is on, soundOn while it
 * is off ("Sound: on" was read as a state by some and as a button by others, flow round of 16 Dec 2026).
 */
export const WORDS = {
  english: {
    play: 'Play', pause: 'Pause', replay: 'Replay', again: 'Play again', back: 'Back', next: 'Next',
    soundOff: 'Turn sound off', soundOn: 'Turn sound on', press: 'Press Play', scene: 'Scene {n} of {of}',
    pictures: 'Pictures for: {title}', dot: 'Scene {n}: {title}', position: 'Position in the reel', where: '{at} of {total}, scene {n}: {title}',
    intro: 'Sound will start. Use Next and Back any time.',
    quiet: 'The sound is off. Turn it on to have it read aloud. Use Next and Back any time.',
    still: 'This line is still being recorded. It plays in a moment.',
    offline: 'Waiting for the internet.',
    device: "Read in this device's own voice. For our storyteller's warm recorded voice, add Pixel Reel to Claude: {link}"
  },
  french: {
    play: 'Lire', pause: 'Pause', replay: 'Revoir', again: 'Revoir', back: 'Retour', next: 'Suivant',
    soundOff: 'Couper le son', soundOn: 'Activer le son', press: 'Appuyez sur Lire', scene: 'Scène {n} sur {of}',
    pictures: 'Images pour : {title}', dot: 'Scène {n} : {title}', position: 'Position dans le reel', where: '{at} sur {total}, scène {n} : {title}',
    intro: 'Le son va démarrer. Utilisez Suivant et Retour à tout moment.',
    quiet: "Le son est coupé. Activez-le pour l'entendre à voix haute. Utilisez Suivant et Retour à tout moment.",
    still: "Cette phrase est encore en cours d'enregistrement. Elle arrive dans un instant.",
    offline: "En attente d'internet.",
    device: 'Lu avec la voix de cet appareil. Pour la voix enregistrée de notre conteur, ajoutez Pixel Reel à Claude : {link}'
  },
  german: {
    play: 'Start', pause: 'Pause', replay: 'Nochmal', again: 'Nochmal', back: 'Zurück', next: 'Weiter',
    soundOff: 'Ton ausschalten', soundOn: 'Ton einschalten', press: 'Start drücken', scene: 'Szene {n} von {of}',
    pictures: 'Bilder zu: {title}', dot: 'Szene {n}: {title}', position: 'Position im Reel', where: '{at} von {total}, Szene {n}: {title}',
    intro: 'Der Ton startet gleich. Weiter und Zurück gehen jederzeit.',
    quiet: 'Der Ton ist aus. Schalten Sie ihn ein, dann wird vorgelesen. Weiter und Zurück gehen jederzeit.',
    still: 'Dieser Satz wird noch aufgenommen. Er kommt gleich.',
    offline: 'Warte auf das Internet.',
    device: 'Mit der Stimme dieses Geräts vorgelesen. Für die aufgenommene Stimme unseres Erzählers fügen Sie Pixel Reel zu Claude hinzu: {link}'
  },
  spanish: {
    play: 'Reproducir', pause: 'Pausa', replay: 'Repetir', again: 'Repetir', back: 'Atrás', next: 'Siguiente',
    soundOff: 'Silenciar', soundOn: 'Activar sonido', press: 'Pulsa Reproducir', scene: 'Escena {n} de {of}',
    pictures: 'Imágenes de: {title}', dot: 'Escena {n}: {title}', position: 'Posición en el reel', where: '{at} de {total}, escena {n}: {title}',
    intro: 'El sonido va a empezar. Usa Siguiente y Atrás cuando quieras.',
    quiet: 'El sonido está apagado. Actívalo para oírlo en voz alta. Usa Siguiente y Atrás cuando quieras.',
    still: 'Esta frase todavía se está grabando. Llega en un momento.',
    offline: 'Esperando a internet.',
    device: 'Leído con la voz de este dispositivo. Para la voz grabada de nuestro narrador, añade Pixel Reel a Claude: {link}'
  },
  italian: {
    play: 'Riproduci', pause: 'Pausa', replay: 'Rivedi', again: 'Rivedi', back: 'Indietro', next: 'Avanti',
    soundOff: 'Disattiva audio', soundOn: 'Attiva audio', press: 'Premi Riproduci', scene: 'Scena {n} di {of}',
    pictures: 'Immagini per: {title}', dot: 'Scena {n}: {title}', position: 'Posizione nel reel', where: '{at} di {total}, scena {n}: {title}',
    intro: "L'audio sta per partire. Usa Avanti e Indietro quando vuoi.",
    quiet: "L'audio è spento. Attivalo per sentirlo ad alta voce. Usa Avanti e Indietro quando vuoi.",
    still: 'Questa frase è ancora in registrazione. Arriva tra un attimo.',
    offline: 'In attesa di internet.',
    device: 'Letto con la voce di questo dispositivo. Per la voce registrata del nostro narratore, aggiungi Pixel Reel a Claude: {link}'
  },
  portuguese: {
    play: 'Iniciar', pause: 'Pausa', replay: 'Rever', again: 'Rever', back: 'Voltar', next: 'Seguinte',
    soundOff: 'Desativar som', soundOn: 'Ativar som', press: 'Toque em Iniciar', scene: 'Cena {n} de {of}',
    pictures: 'Imagens de: {title}', dot: 'Cena {n}: {title}', position: 'Posição no reel', where: '{at} de {total}, cena {n}: {title}',
    intro: 'O som vai começar. Use Seguinte e Voltar quando quiser.',
    quiet: 'O som está desligado. Ative-o para ouvir em voz alta. Use Seguinte e Voltar quando quiser.',
    still: 'Esta frase ainda não foi gravada. Chega num instante.',
    offline: 'À espera da internet.',
    device: 'Lido com a voz deste aparelho. Para a voz gravada do nosso narrador, adicione o Pixel Reel ao Claude: {link}'
  },
  dutch: {
    play: 'Afspelen', pause: 'Pauze', replay: 'Opnieuw', again: 'Opnieuw', back: 'Terug', next: 'Volgende',
    soundOff: 'Geluid uitzetten', soundOn: 'Geluid aanzetten', press: 'Druk op Afspelen', scene: 'Scène {n} van {of}',
    pictures: 'Beelden bij: {title}', dot: 'Scène {n}: {title}', position: 'Positie in de reel', where: '{at} van {total}, scène {n}: {title}',
    intro: 'Het geluid gaat beginnen. Gebruik Volgende en Terug wanneer je wilt.',
    quiet: 'Het geluid staat uit. Zet het aan om het te laten voorlezen. Gebruik Volgende en Terug wanneer je wilt.',
    still: 'Deze zin wordt nog opgenomen. Hij komt zo.',
    offline: 'Wachten op internet.',
    device: 'Voorgelezen met de stem van dit apparaat. Voor de opgenomen stem van onze verteller voegt u Pixel Reel toe aan Claude: {link}'
  }
};

/**
 * What the player in a chat says while a reel is being recorded, or cannot be shown. It says what is being done, the voice
 * added to the reel, and names nobody: "Peter has read 2 of 6 lines" named a reader nobody had met (15 Dec 2026), and a
 * storyteller reading was a real person reading their text to a fresh marker, where "Adding the voice" was the reel
 * getting its voice (16 Dec 2026), as on a reel's own page (waitingFor in site/js/reels.js).
 */
export const APP_WORDS = {
  english: {
    recording: 'Adding the voice', soon: 'The reel plays here as soon as it is ready.',
    read: 'Voice: {done} of {of} lines. The reel plays here in a moment.',
    turn: 'Waiting its turn', turnWords: 'Another reel is being recorded first. Yours plays here as soon as it is ready.',
    open: 'Open it in its own page', failed: 'This reel could not be made',
    gone: 'No reel here', goneWords: 'It has been deleted.'
  },
  french: {
    recording: 'Ajout de la voix', soon: "Le reel se lance ici dès qu'il est prêt.",
    read: 'Voix : {done} lignes sur {of}. Le reel se lance ici dans un instant.',
    turn: 'En attente', turnWords: "Un autre reel est enregistré d'abord. Le vôtre se lance ici dès qu'il est prêt.",
    open: "L'ouvrir dans sa propre page", failed: "Ce reel n'a pas pu être créé",
    gone: 'Pas de reel ici', goneWords: 'Il a été supprimé.'
  },
  german: {
    recording: 'Die Stimme kommt dazu', soon: 'Das Reel spielt hier, sobald es fertig ist.',
    read: 'Stimme: {done} von {of} Zeilen. Das Reel spielt hier gleich.',
    turn: 'Wartet, bis es an der Reihe ist', turnWords: 'Zuerst wird ein anderes Reel aufgenommen. Ihres spielt hier, sobald es fertig ist.',
    open: 'Auf eigener Seite öffnen', failed: 'Dieses Reel konnte nicht erstellt werden',
    gone: 'Hier ist kein Reel', goneWords: 'Es wurde gelöscht.'
  },
  spanish: {
    recording: 'Añadiendo la voz', soon: 'El reel se reproduce aquí en cuanto esté listo.',
    read: 'Voz: {done} de {of} líneas. El reel se reproduce aquí en un momento.',
    turn: 'Esperando su turno', turnWords: 'Primero se está grabando otro reel. El tuyo se reproduce aquí en cuanto esté listo.',
    open: 'Abrirlo en su propia página', failed: 'No se pudo crear este reel',
    gone: 'Aquí no hay ningún reel', goneWords: 'Se ha borrado.'
  },
  italian: {
    recording: 'Aggiunta della voce', soon: 'Il reel parte qui appena è pronto.',
    read: 'Voce: {done} di {of} righe. Il reel parte qui tra un attimo.',
    turn: 'In attesa del suo turno', turnWords: 'Prima viene registrato un altro reel. Il tuo parte qui appena è pronto.',
    open: 'Aprilo nella sua pagina', failed: 'Non è stato possibile creare questo reel',
    gone: "Qui non c'è nessun reel", goneWords: 'È stato eliminato.'
  },
  portuguese: {
    recording: 'A juntar a voz', soon: 'O reel começa aqui assim que estiver pronto.',
    read: 'Voz: {done} de {of} linhas. O reel começa aqui num instante.',
    turn: 'À espera da sua vez', turnWords: 'Outro reel é gravado primeiro. O seu começa aqui assim que estiver pronto.',
    open: 'Abrir na sua própria página', failed: 'Não foi possível criar este reel',
    gone: 'Não há nenhum reel aqui', goneWords: 'Foi apagado.'
  },
  dutch: {
    recording: 'De stem komt erbij', soon: 'De reel speelt hier af zodra hij klaar is.',
    read: 'Stem: {done} van {of} regels. De reel speelt hier zo af.',
    turn: 'Wacht op zijn beurt', turnWords: 'Eerst wordt een andere reel opgenomen. De jouwe speelt hier af zodra hij klaar is.',
    open: 'Openen op een eigen pagina', failed: 'Deze reel kon niet worden gemaakt',
    gone: 'Hier is geen reel', goneWords: 'Hij is verwijderd.'
  }
};

/** Each language's code, as a page's lang attribute and a browser's voices name it. */
export const LANG_CODES = { english: 'en', french: 'fr', german: 'de', spanish: 'es', italian: 'it', portuguese: 'pt', dutch: 'nl' };

/**
 * A language as a reel names it (spanish), from that name or its code in any case (es, es-ES,
 * Spanish): Claude writes the code as often as the name, and being sent back for it costs a
 * round for nothing. Anything else is given back as it was, for the check to turn away.
 */
export function languageNamed(value) {
  if (typeof value !== 'string') return value;
  const said = value.trim().toLowerCase();
  if (Object.hasOwn(LANG_CODES, said)) return said;
  return Object.keys(LANG_CODES).find((name) => LANG_CODES[name] === said.split(/[-_]/)[0]) ?? value;
}

/** The player's words in `language` (as a reel names it: french), or in English for one it has none for. */
export function wordsFor(language) {
  return WORDS[language] ?? WORDS.english;
}

/** `words` with each {name} in it replaced by that name's value. */
export function filled(words, values) {
  return words.replace(/\{(\w+)\}/g, (all, name) => (name in values ? String(values[name]) : all));
}
