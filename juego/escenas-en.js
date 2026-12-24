// Role-play scenes. o: [reply, Spanish, isGood, why it is not good]
const ESCENAS = [
  { id: 'interview', titulo: 'Job interview', nivel: 'B2', icono: 'briefcase', rol: 'Te entrevistan para un puesto en una empresa internacional.', turnos: [
    { n: ['Thanks for coming in. Could you tell me a bit about yourself?', 'Gracias por venir. ¿Puede contarme un poco sobre usted?'], o: [
      ["Sure. I've been working in IT for five years, mainly on web applications.", 'Claro. Llevo cinco años en informática, sobre todo en aplicaciones web.', true],
      ['I am working in IT since five years.', '', false, 'Con “since” y duración se usa present perfect: “I\'ve been working for five years”.'],
      ['Well, what do you want to know? I have many things.', '', false, 'Suena brusco y vago en una entrevista.']] },
    { n: ['What would you say is your greatest strength?', '¿Cuál diría que es su mayor fortaleza?'], o: [
      ["I'd say I'm good at solving problems under pressure.", 'Diría que soy bueno resolviendo problemas bajo presión.', true],
      ['I am very good in solve problems.', '', false, 'Es “good at solving”, no “good in solve”.'],
      ['My strength is that I have no weaknesses.', '', false, 'Suena arrogante.']] },
    { n: ['Why are you looking for a new job?', '¿Por qué busca un nuevo trabajo?'], o: [
      ["I'm looking for a role where I can keep growing and take on more responsibility.", 'Busco un puesto donde seguir creciendo y asumir más responsabilidad.', true],
      ['Because my boss is horrible and I hate him.', '', false, 'Nunca hables mal de tu trabajo anterior.'],
      ['Because I want earn more money only.', '', false, 'Falta “to” (want to earn) y suena poco motivado.']] },
    { n: ['Do you have any questions for us?', '¿Tiene alguna pregunta para nosotros?'], o: [
      ['Yes. What would a typical day look like in this role?', 'Sí. ¿Cómo sería un día típico en este puesto?', true],
      ['No, nothing. Can I go now?', '', false, 'Preguntar muestra interés; irse así no.'],
      ['Yes. How is the typical day?', '', false, 'Para pedir una descripción se usa “What is it like?” o “What would it look like?”.']] }
  ] },
  { id: 'restaurant', titulo: 'At the restaurant', nivel: 'B1', icono: 'utensils', rol: 'Cenas fuera y algo sale mal con tu pedido.', turnos: [
    { n: ['Good evening. Have you booked a table?', 'Buenas noches. ¿Han reservado mesa?'], o: [
      ['Yes, we have a reservation for two under Page.', 'Sí, tenemos una reserva para dos a nombre de Page.', true],
      ['Yes, I have booked for two persons to the name Page.', '', false, 'Es “two people” y “under the name”.'],
      ['Give me a table for two.', '', false, 'Sin “please” ni “could” suena a orden.']] },
    { n: ['Are you ready to order?', '¿Listos para pedir?'], o: [
      ["Could I have the grilled salmon, please?", '¿Me trae el salmón a la parrilla, por favor?', true],
      ['I want the salmon.', '', false, 'Se entiende, pero “Could I have…?” es la forma educada.'],
      ['Bring me salmon grilled.', '', false, 'Orden brusca y el adjetivo va antes: “grilled salmon”.']] },
    { n: ['Here you are: one chicken salad.', 'Aquí tiene: una ensalada de pollo.'], o: [
      ["Sorry, I think there's been a mistake. I ordered the salmon.", 'Disculpe, creo que hubo un error. Pedí el salmón.', true],
      ['This is wrong. You are bad.', '', false, 'Demasiado agresivo.'],
      ['Sorry, I had asked salmon.', '', false, 'Es “asked for” o mejor “ordered”.']] },
    { n: ["I'm so sorry. I'll bring it right away. Anything else in the meantime?", 'Lo siento mucho. Lo traigo enseguida. ¿Algo más mientras tanto?'], o: [
      ['Could we get some more water, please?', '¿Nos trae más agua, por favor?', true],
      ['Yes, more water for favour.', '', false, '“Por favor” es “please”.'],
      ['We could get more water?', '', false, 'En preguntas, el modal va antes: “Could we…?”.']] }
  ] },
  { id: 'airport', titulo: 'At the airport', nivel: 'B1', icono: 'plane', rol: 'Haces el check-in de un vuelo internacional.', turnos: [
    { n: ['Good morning. May I see your passport, please?', 'Buenos días. ¿Me permite su pasaporte?'], o: [
      ['Sure, here you are.', 'Claro, aquí tiene.', true],
      ['Yes, take.', '', false, 'Al entregar algo se dice “Here you are”.'],
      ['Sure, here is it.', '', false, 'El orden es “Here it is”.']] },
    { n: ['Are you checking any bags?', '¿Va a facturar alguna maleta?'], o: [
      ["Just one suitcase. I'll take the backpack on board.", 'Solo una maleta. La mochila la llevo a bordo.', true],
      ['Only one luggage.', '', false, '“Luggage” es incontable: “one suitcase” o “one piece of luggage”.'],
      ['I check one maleta.', '', false, 'Falta el presente continuo y “maleta” es “suitcase”.']] },
    { n: ['Would you like a window or an aisle seat?', '¿Ventana o pasillo?'], o: [
      ["An aisle seat, please, if there's one available.", 'Pasillo, por favor, si queda alguno.', true],
      ['I prefer the corridor.', '', false, 'En un avión el pasillo es “aisle”.'],
      ['A window chair, please.', '', false, 'El asiento es “seat”, no “chair”.']] },
    { n: ["Your flight has been delayed by an hour, I'm afraid.", 'Me temo que su vuelo se retrasó una hora.'], o: [
      ['I see. Will I still make my connection in Miami?', 'Entiendo. ¿Alcanzaré mi conexión en Miami?', true],
      ['I will lose my connection?', '', false, 'Perder un vuelo es “miss”, y en pregunta va “Will I…?”.'],
      ['That is your fault!', '', false, 'No ayuda y es agresivo.']] }
  ] },
  { id: 'doctor', titulo: 'Seeing the doctor', nivel: 'B1', icono: 'stethoscope', rol: 'Te sientes mal y vas a consulta.', turnos: [
    { n: ['So, what seems to be the problem?', 'Bueno, ¿qué le ocurre?'], o: [
      ["I've had a sore throat and a fever for three days.", 'Llevo tres días con dolor de garganta y fiebre.', true],
      ['I have fever since three days.', '', false, 'Duración: “I\'ve had a fever for three days”.'],
      ['My throat makes me damage.', '', false, 'Se dice “My throat hurts”.']] },
    { n: ['Are you taking any medication at the moment?', '¿Está tomando algún medicamento?'], o: [
      ["Only some paracetamol, but it hasn't helped much.", 'Solo paracetamol, pero no ha ayudado mucho.', true],
      ['No, I am not drinking medicine.', '', false, 'Los medicamentos se “take”, no se “drink”.'],
      ['Yes, I took yet some pills.', '', false, '“Yet” no va ahí; sería “I\'ve already taken…”.']] },
    { n: ["It looks like a throat infection. You should rest for a couple of days.", 'Parece una infección de garganta. Descanse un par de días.'], o: [
      ['Should I stay off work, then?', 'Entonces, ¿debo faltar al trabajo?', true],
      ['Must I to stay at home?', '', false, 'Después de “must” no va “to”.'],
      ['I should not work, or yes?', '', false, 'Es un calco de “¿o sí?”.']] }
  ] },
  { id: 'meeting', titulo: 'Disagreeing in a meeting', nivel: 'C1', icono: 'users', rol: 'Tu equipo quiere lanzar el proyecto antes de tiempo y no estás de acuerdo.', turnos: [
    { n: ["I think we should launch next week. What's your take?", 'Creo que deberíamos lanzar la próxima semana. ¿Qué opinas?'], o: [
      ["I see where you're coming from, but I have some reservations about the timing.", 'Entiendo tu postura, pero tengo reservas sobre el momento.', true],
      ["No. That's a terrible idea.", '', false, 'Muy directo para una reunión profesional.'],
      ['I am not of accord with you.', '', false, 'Calco de “no estoy de acuerdo”: es “I don\'t agree”.']] },
    { n: ['What exactly worries you?', '¿Qué te preocupa exactamente?'], o: [
      ["We haven't finished testing, so we'd be running a considerable risk.", 'No hemos terminado las pruebas; correríamos un riesgo considerable.', true],
      ['The tests are not yet finish.', '', false, 'Es “haven\'t been finished yet”.'],
      ['Everything. It will be a disaster surely.', '', false, 'Alarmista y sin argumento.']] },
    { n: ['The client is expecting it, though.', 'Pero el cliente lo está esperando.'], o: [
      ['Fair point. Could we offer them a phased release instead?', 'Buen punto. ¿Y si les ofrecemos una entrega por fases?', true],
      ['The client can wait, it is not my problem.', '', false, 'Cierra la conversación y suena irresponsable.'],
      ['We could to give them a part.', '', false, 'Sin “to” después de “could”.']] },
    { n: ["That might work. Can you put a plan together?", 'Eso podría funcionar. ¿Puedes preparar un plan?'], o: [
      ["Absolutely. I'll have a draft on your desk by Thursday.", 'Por supuesto. Tendrás un borrador el jueves.', true],
      ['Yes, I will have it until Thursday.', '', false, 'Para una fecha límite es “by”, no “until”.'],
      ['Okay, I make it.', '', false, 'Para una promesa: “I\'ll do it”.']] }
  ] },
  { id: 'smalltalk', titulo: 'Small talk at a party', nivel: 'B1', icono: 'party-popper', rol: 'Conoces a alguien en una reunión de amigos.', turnos: [
    { n: ["Hi! I don't think we've met. I'm Sam.", '¡Hola! Creo que no nos conocemos. Soy Sam.'], o: [
      ["Nice to meet you, Sam. I'm a friend of Maria's.", 'Encantado, Sam. Soy amigo de Maria.', true],
      ['Encantated. I am friend from Maria.', '', false, '“Encantado” es “Nice to meet you”; y es “a friend of Maria\'s”.'],
      ['Who are you?', '', false, 'Sam ya se presentó; suena cortante.']] },
    { n: ['So, what do you do?', '¿Y a qué te dedicas?'], o: [
      ['I work in software. How about you?', 'Trabajo en software. ¿Y tú?', true],
      ['I do many things: eat, sleep...', '', false, '“What do you do?” pregunta por tu trabajo.'],
      ['I am working like programmer.', '', false, 'Es “I work as a programmer”.']] },
    { n: ["I've just come back from a trip to Peru.", 'Acabo de volver de un viaje a Perú.'], o: [
      ['No way! What was it like?', '¡No me digas! ¿Qué tal estuvo?', true],
      ['How was like?', '', false, 'Es “What was it like?” o “How was it?”.'],
      ['Okay.', '', false, 'Mata la conversación; haz una pregunta.']] },
    { n: ['Amazing. We should grab a coffee sometime.', 'Increíble. Deberíamos tomar un café algún día.'], o: [
      ["I'd love to. Here's my number.", 'Me encantaría. Este es mi número.', true],
      ['I would love.', '', false, 'Falta completar: “I\'d love to”.'],
      ['Yes, we go to take coffee.', '', false, 'El café se “have” o “grab”, y es “Let\'s…”.']] }
  ] },
  { id: 'phone', titulo: 'Calling customer service', nivel: 'B2', icono: 'phone', rol: 'Te cobraron dos veces y llamas para reclamar.', turnos: [
    { n: ['Customer service, how can I help you?', 'Atención al cliente, ¿en qué puedo ayudarle?'], o: [
      ["Hi, I'm calling because I've been charged twice for the same order.", 'Llamo porque me cobraron dos veces el mismo pedido.', true],
      ['Hi, I call because you charged me two times the same.', '', false, 'Para lo que haces ahora: “I\'m calling”.'],
      ['Give me back my money now.', '', false, 'Explica el problema antes y con cortesía.']] },
    { n: ['Could you give me your order number?', '¿Me da su número de pedido?'], o: [
      ["Of course. Just a moment, I'll look it up.", 'Claro. Un momento, lo busco.', true],
      ['Of course, I will search it.', '', false, 'Buscar un dato es “look up” (o “look for”, no “search it”).'],
      ['Wait a moment, I look up it.', '', false, 'Con pronombre: “look it up”.']] },
    { n: ["I can see the duplicate payment. The refund will take up to ten days.", 'Veo el pago duplicado. El reembolso tarda hasta diez días.'], o: [
      ['Is there any way you could speed it up?', '¿Habría forma de acelerarlo?', true],
      ['Ten days is too much, do it faster.', '', false, 'Una pregunta indirecta consigue más.'],
      ['Can you to make it more fast?', '', false, 'Sin “to” y es “faster”.']] },
    { n: ["I'll mark it as urgent. Anything else?", 'Lo marcaré como urgente. ¿Algo más?'], o: [
      ["No, that's everything. Thanks for your help.", 'No, eso es todo. Gracias por su ayuda.', true],
      ['No, nothing more. Goodbye for all.', '', false, 'No es una despedida en inglés.'],
      ["No, that's all. Thanks for help me.", '', false, 'Después de “for” va -ing: “for helping me”.']] }
  ] },
  { id: 'raise', titulo: 'Asking for a raise', nivel: 'C1', icono: 'banknote', rol: 'Pides un aumento a tu jefa.', turnos: [
    { n: ['You wanted to talk to me?', '¿Querías hablar conmigo?'], o: [
      ["Yes. I was hoping we could discuss my salary.", 'Sí. Quería que habláramos de mi salario.', true],
      ['Yes. I want more money.', '', false, 'Demasiado directo; suaviza la apertura.'],
      ['Yes. I would like that we speak of my salary.', '', false, '“Would like that we…” es un calco; usa “I\'d like to discuss…”.']] },
    { n: ['Go ahead. What did you have in mind?', 'Adelante. ¿Qué tenías en mente?'], o: [
      ["Over the past year I've taken on far more responsibility, including leading two projects.", 'En el último año asumí mucha más responsabilidad, incluidos dos proyectos.', true],
      ['My rent went up, so you have to pay me more.', '', false, 'Argumenta con tu aporte, no con tus gastos.'],
      ['In the last year I assumed more responsibilities and I lead two projects since then.', '', false, 'Con “since then” se usa present perfect: “I\'ve led”.']] },
    { n: ["Budgets are tight this quarter, I'm afraid.", 'Me temo que el presupuesto está ajustado este trimestre.'], o: [
      ["I understand. Would you be open to revisiting this in three months?", 'Entiendo. ¿Podríamos retomarlo en tres meses?', true],
      ["Then I'll quit.", '', false, 'Una amenaza cierra la puerta.'],
      ['I understand. Can we revisit about this later?', '', false, '“Revisit” no lleva “about”.']] },
    { n: ["That seems reasonable. Let's set some clear targets.", 'Parece razonable. Fijemos objetivos claros.'], o: [
      ["That sounds great. I'll draft them and send them over tomorrow.", 'Genial. Los redacto y te los envío mañana.', true],
      ['Sounds great. Tomorrow I send you.', '', false, 'Falta “will” y el objeto: “I\'ll send them to you”.'],
      ['As you want.', '', false, 'Muestra iniciativa.']] }
  ] }
];
