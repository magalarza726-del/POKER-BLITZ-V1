# Investigación V2.2.0

## Estudio masivo congelado V2.1.3
59.400 partidas, todas concluidas, 3 partidas con incidencias, 220 variantes, 11 personajes. Recomendados: Némesis, Midas y Vórtice. No es una prueba causal de cartas individuales. [Artefacto original](https://github.com/magalarza726-del/POKER-BLITZ-V1/actions/runs/46563880201/artifacts/15448149073).

## Ensayos posteriores
- [204 duelos: efectos y reducción de Color combinada](v220-targeted-pilot.json). Resultado combinado no favoreció Sibaris.
- [240 duelos: Sibaris y Color aislado](v220-sibaris-pilot.json). Color=4 no redujo su frecuencia y las variantes de Sibaris no justificaron reemplazarlo.
- [330 duelos: decisiones y construcción](v220-decision-policy-pilot.json). Al corregir la IA, Escalera 179→398 y Color 472→332, conservando recompensas. No se atribuye el cambio a una única corrección.
- [400 duelos: revalidación](v220-revalidate-decks.json). Némesis temático 52,5% frente a 60%; Vórtice 67,5% frente a 82,5%; Sibaris original 57,5% frente a variante masiva 77,5%; Midas exacto 65% frente a 85%, pero introduce Vínculo Noble sin sinergia suficiente.
- [220 duelos: Maestro restrictivo y decks](v220-final-candidate-pilot.json). No se adopta la restricción: Midas 75→80%.
- [200 duelos Battle y 12 Party: Midas y Torbellino](v220-midas-whirl-pilot.json). Ninguna sustitución Hyper mejora el índice del Midas original; Torbellino pasa pruebas de 2, 4, 7 y 10 jugadores.
- [200 duelos: ajustes focalizados](v220-final-deck-tuning.json). No se adopta ninguno de los candidatos de Sibaris/Midas.
- [137 partidas: versión final](v220-release-validation.json). 110 Battle y 27 Party; cero incidencias registradas, 50.639 eventos. Midas 80%, Némesis 70%, Vórtice 60%, Sibaris 55%, Regulus 15%, Maverick 20% en 20 duelos por personaje; no es un ranking definitivo.

## Decisiones
Conservar recompensas de póker, catálogo, Sibaris y Midas. Mejorar control de Pequeño Torbellino, valoración de cartas reveladas, y separar rutas de Escalera y Color. Adoptar versiones temáticas de Némesis y Vórtice como ajuste experimental de listas. No añadir cartas ni penalizar defensas globalmente. Midas, Regulus y Maverick requieren investigación posterior; una calibración de 40 duelos no constituye validación estadística robusta. La nueva IA cambia las condiciones respecto al estudio congelado. Probar jugadores humanos y multijugador Battle antes de afirmar balance general.
