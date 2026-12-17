// The show id is the stable link between the schedule, illustration and audio.
const catalogue = {
  "13_global_noon": ["world", "World Music", "#ffae50", "Trommeln geben den Takt vor. Melodien aus aller Welt antworten und wandern von einem Rhythmus zum nächsten."],
  pure_metal: ["metal", "Heavy Metal", "#ff6545", "Verzerrte Gitarren, donnernde Drums und die kurze Stille, bevor das nächste Riff einschlägt."],
  "11_open_road_country": ["country", "Country", "#ffc27e", "Eine Akustikgitarre, eine staubige Straße und Geschichten von Menschen, die aufbrechen oder nach Hause kommen."],
  "01_electronic_depths": ["electronic", "Electronic", "#73deff", "Ein tiefer Puls unter schwebenden Synthesizern. Mit jedem Takt öffnet sich der Raum ein Stück weiter."],
  "14_northern_skies": ["indie", "Indie", "#89ebbd", "Helle Gitarren und eine Spur Melancholie. Indie für die letzte Stunde Licht an einem langen Sommertag."],
  "08_morning_soul": ["soul", "Soul", "#ffac69", "Warme Stimmen und ein Bass, der den Morgen in Bewegung bringt. Klassischer Soul trifft auf neue Grooves."],
  "18_granuaile_the_sea_and_the_crown": ["irish", "Irish Folk", "#a9e7bc", "Irlands wilde Westküste im 16. Jahrhundert. Die Fiedel erzählt vom Leben der Seefahrerin Grace O’Malley."],
  "20_blue_structures_eine_reise_durch_den_jazz": ["jazz", "Jazz", "#8ddafa", "Ein Bläser setzt ein, das Schlagzeug widerspricht. Zwischen Cool Jazz und freier Improvisation entsteht ein Gespräch."],
  "17_blues_at_five": ["blues", "Blues", "#ffbb7d", "Vom Mississippi bis nach Chicago zieht sich eine Gitarrenspur durch Lieder über Arbeit, Reue und Hoffnung."],
  baroque: ["baroque", "Barock", "#ffcb77", "Eine Orgel füllt das Kirchenschiff. Im Wechsel von Klage und Trost erzählt die sakrale Musik des Barock von der Hoffnung auf Erlösung.", "Licht, Leid und Erlösung"],
  "07_kingston_skies_reggae": ["reggae", "Reggae", "#ffcd48", "Der Bass rollt, die Gitarre spielt dazwischen. Von Roots bis Dub verbindet Kingston Skies Gelassenheit mit Widerstand."],
  golden_days_neon_nights: ["disco", "70s & 80s", "#ff9bcc", "Streicher, glitzernde Disconächte und die ersten Synthie-Hooks. Eine Zeitreise durch den Pop der Siebziger und Achtziger.", "Golden Days, Neon Nights"],
  rap_no_peace_in_the_signal: ["rap", "Rap", "#ff765d", "Zwischen Schlagzeilen und Sirenen verschafft sich eine Stimme Gehör. Politischer Rap über Miete, Macht und Widerstand.", "No Peace in the Signal"],
  balkan_disco: ["balkan", "Balkan Brass", "#ffd266", "Kroatische Refrains, rasante Bläsersätze und Clubbeats. Wenn das Akkordeon einsetzt, tanzt die ganze Straße."],
  r_b_velvet_after_midnight: ["rnb", "R&B", "#ffa0df", "Neon spiegelt sich im Regen. Über weichen Bässen erzählen leise Stimmen von späten Gesprächen und flüchtiger Nähe.", "Velvet After Midnight"],
  saxophone_tunes: ["sax", "Saxophone", "#ffd583", "Mal ein Flüstern, mal ein scharfer Ruf. Das Saxophon wechselt die Rolle zwischen Big Band, Funk und Elektro."],
  chanson_lectrique: ["chanson", "Chanson", "#ff9884", "Paris nach Sonnenuntergang. Französische Chansons erzählen mit Zärtlichkeit und Biss von den Schattenseiten der Liebe."]
};

// The archive includes one episode outside the weekly live rotation.
const baroque = {
  en: ["Baroque", "An organ fills the nave. Between lament and consolation, sacred Baroque music tells of the hope of redemption."],
  fr: ["Baroque", "L’orgue emplit la nef. Entre lamentation et réconfort, la musique sacrée baroque chante l’espoir de la rédemption."],
  es: ["Barroco", "El órgano llena la nave. Entre el lamento y el consuelo, la música sacra del Barroco canta a la esperanza de redención."],
  it: ["Barocco", "L’organo riempie la navata. Tra lamento e conforto, la musica sacra barocca racconta la speranza della redenzione."],
  nl: ["Barok", "Het orgel vult de kerk. Tussen weeklacht en troost vertelt de geestelijke barokmuziek over de hoop op verlossing."],
  pl: ["Barok", "Organy wypełniają nawę kościoła. Między lamentem a pocieszeniem barokowa muzyka sakralna opowiada o nadziei na zbawienie."],
  pt: ["Barroco", "O órgão enche a nave. Entre o lamento e o consolo, a música sacra barroca canta a esperança de redenção."],
  sv: ["Barock", "Orgeln fyller kyrkorummet. Mellan klagan och tröst berättar barockens kyrkomusik om hoppet om försoning."],
  da: ["Barok", "Orglet fylder kirkerummet. Mellem klage og trøst fortæller barokkens kirkemusik om håbet om forløsning."],
  hr: ["Barok", "Orgulje ispunjavaju crkvu. Između tužaljke i utjehe barokna sakralna glazba govori o nadi u spasenje."]
};

export function worldsFor(shows, locale, description) {
  return Object.entries(catalogue)
    .filter(([id]) => shows[id] || id === "baroque")
    .map(([id, [key, genre, accent, de, title]]) => {
      const translated = id === "baroque" && baroque[locale];
      return {
        id, key, accent, title: title || shows[id].shortTitle,
        genre: translated ? translated[0] : genre,
        copy: translated ? translated[1] : locale === "de" ? de : description({ showId: id, show: shows[id] })
      };
    });
}

const labels = {
  de: ["Klangwelten", "Jede Stunde eine neue Sendung.", "Live hören", "Klangreise starten", "Scrollen zum Entdecken", "Hörprobe", "Ton beim Scrollen", "Lautstärke", "Menü", "Wetter", "Erneut versuchen", "Ganze Sendung", "Nächster Termin", "Nur im Archiv"],
  en: ["sound worlds", "A different show every hour.", "Listen live", "Start sound tour", "Scroll to explore", "Preview", "Sound on scroll", "Volume", "Menu", "Weather", "Try again", "Full show", "Next broadcast", "Archive only"],
  fr: ["univers sonores", "Une émission différente chaque heure.", "En direct", "Voyage sonore", "Défiler pour explorer", "Extrait", "Son au défilement", "Volume", "Menu", "Météo", "Réessayer", "Émission intégrale", "Prochaine diffusion", "En archive uniquement"],
  es: ["mundos sonoros", "Un programa diferente cada hora.", "En directo", "Viaje sonoro", "Desliza para explorar", "Escuchar", "Sonido al deslizar", "Volumen", "Menú", "Tiempo", "Reintentar", "Programa completo", "Próxima emisión", "Solo en el archivo"],
  it: ["mondi sonori", "Un programma diverso ogni ora.", "In diretta", "Viaggio sonoro", "Scorri per esplorare", "Ascolta", "Audio allo scorrimento", "Volume", "Menu", "Meteo", "Riprova", "Puntata intera", "Prossima messa in onda", "Solo in archivio"],
  nl: ["klankwerelden", "Elk uur een ander programma.", "Luister live", "Start klankreis", "Scroll om te ontdekken", "Fragment", "Geluid bij scrollen", "Volume", "Menu", "Weer", "Opnieuw", "Hele uitzending", "Volgende uitzending", "Alleen in het archief"],
  pl: ["światów dźwięku", "Co godzinę nowa audycja.", "Na żywo", "Podróż dźwiękowa", "Przewiń, aby odkryć", "Fragment", "Dźwięk przy przewijaniu", "Głośność", "Menu", "Pogoda", "Spróbuj ponownie", "Cała audycja", "Następna emisja", "Tylko w archiwum"],
  pt: ["mundos sonoros", "Um programa diferente a cada hora.", "Ouvir ao vivo", "Viagem sonora", "Deslize para explorar", "Amostra", "Som ao deslizar", "Volume", "Menu", "Tempo", "Tentar de novo", "Programa completo", "Próxima emissão", "Apenas no arquivo"],
  sv: ["ljudvärldar", "Ett nytt program varje timme.", "Lyssna live", "Starta ljudresan", "Skrolla för att upptäcka", "Provlyssna", "Ljud vid skrollning", "Volym", "Meny", "Väder", "Försök igen", "Hela programmet", "Nästa sändning", "Endast i arkivet"],
  da: ["lydverdener", "En ny udsendelse hver time.", "Lyt live", "Start lydrejsen", "Rul for at udforske", "Lyt med", "Lyd ved rulning", "Lydstyrke", "Menu", "Vejr", "Prøv igen", "Hele udsendelsen", "Næste udsendelse", "Kun i arkivet"],
  hr: ["zvučnih svjetova", "Svaki sat nova emisija.", "Uživo", "Zvučno putovanje", "Pomiči za istraživanje", "Isječak", "Zvuk pri pomicanju", "Glasnoća", "Izbornik", "Vrijeme", "Pokušaj ponovno", "Cijela emisija", "Sljedeće emitiranje", "Samo u arhivi"]
};

export function tourLabels(locale) {
  const [worlds, line, live, start, scroll, sample, auto, volume, menu, weather, retry, full, next, archive] = labels[locale] || labels.en;
  return { worlds, line, live, start, scroll, sample, auto, volume, menu, weather, retry, full, next, archive };
}
