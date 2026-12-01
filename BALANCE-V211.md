# Auditoría V2.1.1

## Diseño experimental
Dos torneos completos de Battle (55 parejas × 2 asientos × 2 conjuntos de semillas = 220 partidas). Party: 3 metas × 4 tamaños × 5 semillas = 60 partidas. Todas concluyeron sin incidencias registradas. Eventos: 117936. Semillas y resultados en `balance-v211-results.json`.

La primera muestra emparejada reduce la brecha de 85–20% a 65–40%; en la segunda Vórtice obtiene 80%, por lo que el balance no es definitivo. Las políticas de IA también cambiaron; no se aísla causalmente el efecto de cada cambio. El experimento factorial controla tamaño y tipos del deck, mantiene semillas y alterna asientos, pero no mantiene idéntico todo el flujo de números aleatorios tras decisiones divergentes. Una diferencia estimada es local al deck y rival, no una propiedad universal de una carta.

## Prueba humana pendiente
Realizar al menos 12 sesiones Party (2, 4, 7 y 10 participantes, tres por tamaño; alternar metas) y 12 duelos Battle con participantes nuevos y experimentados. Registrar versión, participantes anónimos, experiencia, meta, tiempo de explicación, tiempo por turno, duración, resultado, cartas frustrantes, momentos memorables, puntuaciones de diversión/control/frustración (1–7) y deseo de repetir. No modificar efectos entre sesiones del mismo bloque. Comparar mediana, dispersión y comentarios por modo; no tratar múltiples valoraciones de una partida como observaciones independientes. No hay datos humanos todavía.
