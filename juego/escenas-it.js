// Role-play scenes. o: [reply, Spanish, isGood, why it is not good]
const ESCENAS = [
  { id: 'bar', titulo: 'Al bar', nivel: 'A1', icono: 'coffee', rol: 'Pides el desayuno en un bar italiano.', turnos: [
    { n: ['Buongiorno! Cosa prende?', '¡Buenos días! ¿Qué va a tomar?'], o: [
      ['Un cappuccino e un cornetto, per favore.', 'Un capuchino y un cruasán, por favor.', true],
      ['Un cappuccino y un cornetto, por favor.', '', false, 'En italiano es “e” y “per favore”.'],
      ['Voglio caffè.', '', false, '“Voglio” suena exigente; usa “Vorrei” o pide directo con “per favore”.']] },
    { n: ['Al banco o al tavolo?', '¿En la barra o en la mesa?'], o: [
      ['Al banco, grazie.', 'En la barra, gracias.', true],
      ['In la mesa, grazie.', '', false, 'Es “al tavolo”.'],
      ['Sì, grazie.', '', false, 'Te dan a elegir: responde “al banco” o “al tavolo”.']] },
    { n: ['Sono tre euro.', 'Son tres euros.'], o: [
      ['Posso pagare con la carta?', '¿Puedo pagar con tarjeta?', true],
      ['Posso pagare con la tarjeta?', '', false, 'Tarjeta es “carta”.'],
      ['Puedo pagar con carta?', '', false, '“Puedo” es español: “Posso”.']] }
  ] },
  { id: 'ristorante', titulo: 'Al ristorante', nivel: 'A2', icono: 'utensils', rol: 'Cenas en una trattoria.', turnos: [
    { n: ['Buonasera! Avete prenotato?', '¡Buenas noches! ¿Han reservado?'], o: [
      ['Sì, un tavolo per due a nome Page.', 'Sí, una mesa para dos a nombre de Page.', true],
      ['Sì, una mesa per due.', '', false, 'Mesa es “tavolo”.'],
      ['Sì, ho riservato due persone.', '', false, 'Reservar mesa es “prenotare un tavolo”.']] },
    { n: ['Cosa vi porto di primo?', '¿Qué les traigo de primero?'], o: [
      ['Per me le lasagne, per favore.', 'Para mí la lasaña, por favor.', true],
      ['Per io le lasagne.', '', false, 'Después de preposición: “per me”.'],
      ['Di primo, il dolce.', '', false, 'El “primo” es pasta o arroz, no el postre.']] },
    { n: ['Tutto bene?', '¿Todo bien?'], o: [
      ['Tutto buonissimo, grazie!', '¡Todo riquísimo, gracias!', true],
      ['Tutto molto bene sapore.', '', false, 'No tiene sentido; di “buonissimo”.'],
      ['È molto ricco.', '', false, '“Ricco” es adinerado; la comida es “buona” o “squisita”.']] },
    { n: ['Volete altro?', '¿Desean algo más?'], o: [
      ['No, grazie. Il conto, per favore.', 'No, gracias. La cuenta, por favor.', true],
      ['No, la cuenta per favore.', '', false, 'La cuenta es “il conto”.'],
      ['No, il cuento per favore.', '', false, 'Es “il conto”; “il racconto” es un cuento.']] }
  ] },
  { id: 'albergo', titulo: 'In albergo', nivel: 'A2', icono: 'bed-double', rol: 'Llegas a tu hotel.', turnos: [
    { n: ['Buonasera, come posso aiutarla?', 'Buenas noches, ¿en qué puedo ayudarle?'], o: [
      ['Buonasera, ho una prenotazione per tre notti.', 'Tengo una reserva para tres noches.', true],
      ['Buonasera, tengo una prenotazione.', '', false, '“Tener” es “avere”: “ho”.'],
      ['Buonasera, ho una riserva di tre notti.', '', false, 'Reserva de hotel es “prenotazione”.']] },
    { n: ['Mi dà un documento, per favore?', '¿Me da un documento, por favor?'], o: [
      ['Ecco il mio passaporto.', 'Aquí está mi pasaporte.', true],
      ['Aquí il mio passaporto.', '', false, 'Al entregar algo: “Ecco”.'],
      ['Ecco la mia passaporto.', '', false, '“Passaporto” es masculino: “il mio”.']] },
    { n: ['La sua camera è al secondo piano.', 'Su habitación está en el segundo piso.'], o: [
      ['A che ora è la colazione?', '¿A qué hora es el desayuno?', true],
      ['A che ora è il desayuno?', '', false, 'Desayuno es “la colazione”.'],
      ['Che ora è la colazione?', '', false, 'Falta la “a”: “A che ora…?”.']] }
  ] },
  { id: 'stazione', titulo: 'Alla stazione', nivel: 'A2', icono: 'signpost', rol: 'Compras un billete de tren.', turnos: [
    { n: ['Prego, mi dica.', 'Adelante, dígame.'], o: [
      ['Vorrei un biglietto per Firenze.', 'Quisiera un billete a Florencia.', true],
      ['Vorrei un billete per Firenze.', '', false, 'Billete es “biglietto”.'],
      ['Voglio andare un biglietto a Firenze.', '', false, 'No se “va” un billete: “Vorrei un biglietto”.']] },
    { n: ['Solo andata o andata e ritorno?', '¿Solo ida o ida y vuelta?'], o: [
      ['Andata e ritorno, per favore.', 'Ida y vuelta, por favor.', true],
      ['Ida e vuelta, per favore.', '', false, 'Es “andata e ritorno”.'],
      ['Sì, andata.', '', false, 'Elige una: “solo andata” o “andata e ritorno”.']] },
    { n: ['Il treno parte alle dieci dal binario due.', 'El tren sale a las diez del andén dos.'], o: [
      ['Devo convalidare il biglietto?', '¿Debo validar el billete?', true],
      ['Debo convalidare il biglietto?', '', false, '“Deber” es “devo”.'],
      ['Ho che convalidare il biglietto?', '', false, '“Tener que” es “dovere” o “avere da”, no “ho che”.']] }
  ] },
  { id: 'farmacia', titulo: 'In farmacia', nivel: 'B1', icono: 'pill', rol: 'Te duele la cabeza y entras a una farmacia.', turnos: [
    { n: ['Buongiorno, mi dica.', 'Buenos días, dígame.'], o: [
      ['Ho mal di testa da stamattina.', 'Me duele la cabeza desde esta mañana.', true],
      ['Mi duole la testa desde stamattina.', '', false, 'Es “ho mal di testa” y “da”.'],
      ['Ho dolore di capo desde oggi.', '', false, 'Se dice “mal di testa” y “da”.']] },
    { n: ['È allergico a qualche medicina?', '¿Es alérgico a algún medicamento?'], o: [
      ["No, non sono allergico a niente.", 'No, no soy alérgico a nada.', true],
      ['No, non ho allergico.', '', false, 'Es “essere allergico”: “non sono”.'],
      ['No, sono allergico a niente.', '', false, 'Falta “non” antes del verbo.']] },
    { n: ['Allora le do queste compresse.', 'Entonces le doy estas pastillas.'], o: [
      ['Quante ne devo prendere al giorno?', '¿Cuántas debo tomar al día?', true],
      ['Quante devo tomare al giorno?', '', false, 'Tomar medicina es “prendere”.'],
      ['Quanto devo prendere di loro?', '', false, 'Usa “ne”: “Quante ne devo prendere?”.']] }
  ] },
  { id: 'amici', titulo: 'Fare amicizia', nivel: 'B1', icono: 'party-popper', rol: 'Conoces a alguien en un aperitivo.', turnos: [
    { n: ['Ciao! Non ci siamo già visti?', '¡Hola! ¿No nos hemos visto ya?'], o: [
      ['Non credo. Piacere, sono Jon.', 'No creo. Encantado, soy Jon.', true],
      ['No creo. Encantato, sono Jon.', '', false, 'Encantado al presentarse es “Piacere”.'],
      ['Non penso che sì.', '', false, 'Se dice “Non credo” o “Penso di no”.']] },
    { n: ['Che lavoro fai?', '¿A qué te dedicas?'], o: [
      ['Faccio il programmatore. E tu?', 'Soy programador. ¿Y tú?', true],
      ['Sono lavorando come programmatore.', '', false, 'El gerundio va con “stare”, y basta “Faccio il programmatore”.'],
      ['Trabajo nel computer.', '', false, 'Trabajar es “lavorare”.']] },
    { n: ['Domani andiamo al mare. Vieni con noi?', 'Mañana vamos al mar. ¿Vienes?'], o: [
      ['Volentieri! A che ora ci vediamo?', '¡Con gusto! ¿A qué hora nos vemos?', true],
      ['Con gusto! A che ora ci guardiamo?', '', false, '“Vernos” para quedar es “vedersi”, no “guardarsi”.'],
      ['Sì, io venire.', '', false, 'Conjuga: “Vengo!”.']] }
  ] }
];
