# POKER BLITZ V2.1.2 — Reglamento

## Modalidades
- **Blitz Party**: 28 cartas distintas (23 Super, 5 Counter), tres copias de cada una: 84 Power Cards en un único mazo compartido. No hay HyperCards, Hyper Zone ni encantamientos. No se construyen decks.
- **Blitz Battle**: 62 cartas distintas (39 Super, 14 Hyper, 9 Counter). Power Deck personal entre 20+2H y 30+2H cartas, máximo tres copias por Super/Counter. H = 0–3 HyperCards distintas, separadas en Hyper Zone y reutilizables al siguiente turno.
- Ambas modalidades: 2–10 jugadores (simulación de entrenamiento individual permitida). Party: 15, 20 (estándar) o 30 fichas. Battle: 30 fichas. Una baraja de Poker para hasta seis jugadores y dos para siete a diez; con siete jugadores una sola baraja dejaría solo tres naipes libres después del reparto. Si falta una carta, roba solo las disponibles.
- Clase Party celeste #18E0E5; clase Battle verde neón #76FF03. Iconos: Super rayo, Hyper rombo, Counter escudo. Las cartas Party mantienen el mismo efecto en Battle.

## Turno
Mano inicial 4 Power Cards y 7 Poker Cards. Inicio: repón hasta 4 PWC, sin límite máximo de mano. Durante la Main Phase puedes jugar SuperCards, cobrar combinaciones y descartar PWC. En Battle puedes activar hasta tres HyperCards distintas, cada una una vez por turno. Cierre: repón PKC hasta 7 (incluye encantadas), luego efectos de fin de turno y desactiva HyperCards. En Party las PWC usadas o descartadas van a la pila común; barájala cuando se agote el mazo. En Battle regresan a su deck original; HyperCards a su reserva.

## Cobro
Par 1 ficha; trío 3; escalera o color 5; póker 7. No se reutilizan PKC. Los naipes cobrados vuelven al Poker Deck, sin reposición inmediata. Las fichas gastadas y las deudas pendientes no cuentan para ganar. Completa la ronda cuando alguien llegue a la meta elegida; gana quien tenga más fichas entre quienes alcanzaron la meta. Hasta tres rondas adicionales entre empatados, luego empate.

## Respuestas
CounterCards solo durante turno ajeno y ante su disparador. Una respuesta por evento, sin cadenas. La Última Palabra responde a cobros de 3+ fichas; No Es Conmigo a selección perjudicial; Cortocircuito a una activación Hyper si hay otra Hyper activa. Los encantamientos en Battle protegen PKC de otros efectos, pero permiten cobrar combinaciones. El Prestamista mantiene la parte impagada de su deuda hasta pagarla (no puede reactivarse). Secuaz de Fichas excluye otra copia de Secuaz o Espejador Experto para impedir ciclos de copia.

## Catálogo
El texto oficial de los 62 efectos está en app-v2.1.0.html. Las doce nuevas cartas tienen iconografía provisional, sin ilustración definitiva.

## Balance V2.1
- Una exención de costo por familia y turno para Maldición/Vínculo; bonificación solo tras cobrar sus valores. Sin reposición extraordinaria de Artimaña/Caballero.
- Gran Inversor: máximo dos bonificaciones por turno. Coleccionista: dos tipos de cobro. Tierra: cobro mínimo de 3 fichas. Los costos de comodines y los efectos individuales están en el catálogo.
- La resolución de Tiro por la Culata y Operación Táctica se produce después de la SuperCard. Agujero Negro bloquea la HyperCard anunciada por el resto del turno.
- Balance Lab: simulaciones reproducibles, métricas observacionales y exportación CSV. No sustituye pruebas con personas.

- Descarte voluntario múltiple durante la Main Phase. Balance Lab está disponible desde simulaciones, también en los archivos offline de Android.

## V2.1.1
62 cartas conservadas. Listas oficiales recalibradas de Vórtice, Fortuna, Astra, Arkan, Maverick y Soldado. La Última Palabra usa orden circular en simulación; Secuaz selecciona por fichas y tamaño de mano públicos y puede fallar si no hay carta copiable. Balance Lab informa cobros ordinarios y permite sustituciones controladas y matrices factoriales en Battle. El efecto de una carta depende del deck, controles, rivales y política.

## V2.1.2 — Consistencia
El mazo compartido se rebaraja únicamente al intentar robar con el mazo vacío. Los intercambios aleatorios múltiples se realizan con cartas distintas de las manos originales. Números Reales permite elegir la carta numérica y la figura, conserva la carta seleccionada al pagar el coste y la protege hasta finalizar el turno. Artimaña/Caballero conservan al menos una carta cobrable al pagar. Las mediciones factoriales solo incluyen semillas con ambos asientos válidos.

## V2.1.3 — Investigación de balance
No modifica reglas ni efectos de V2.1.2. Calibración Battle compara variantes legales con idéntico tamaño y tipos, preserva cartas bloqueadas y separa las semillas de entrenamiento y validación. El objetivo es reducir la distancia al 50% de victorias frente a los rivales seleccionados. Una variante importada es un deck nuevo; ninguna lista oficial se sustituye automáticamente.

## V2.1.4 — Reglas Antiguas
Solo se activa si existe al menos una PKC propia no protegida y una PKC en el mazo. Intercambiar toda la mano no protegida requiere suficientes cartas de reemplazo y una PWC. Los reemplazos se roban antes de devolver las cartas entregadas, para evitar recuperarlas durante ese mismo intercambio. No cambia el catálogo ni los decks.

## V2.2.0 — Diversidad estratégica
Pequeño Torbellino: cada jugador entrega simultáneamente una PKC no protegida al de su derecha si dispone de una. Quien activa la carta elige su propia entrega; las demás son aleatorias. No se generan PKC adicionales. Los cobros conservan 1/3/5/5/7. Némesis conserva sus CounterCards emblemáticas y reduce generación de recursos/cobros directos; Vórtice modifica una Counter y una Hyper. Los demás decks se mantienen. El motor de IA distingue ruta de escalera de ruta de Color y evalúa cartas reveladas por su contribución a la mano.
