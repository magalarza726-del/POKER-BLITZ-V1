# Investigación de balance — V2.1.3 / V2.1.4

- [Referencia de 110 duelos](v213-baseline-110.json): 110 finalizados, 40.150 eventos, cero incidencias. Midas 70%, Astra 30%, Soldado 55%; muestra pequeña y variable.
- [Sensibilidad de IA](v213-policy-pilot-110.json): mismas 110 configuraciones, solo ponderaciones de siete cartas distintas. 110 finalizados, 42.983 eventos, cuatro incidencias de Reglas Antiguas. No se adopta la política (Maverick 80%, Sibaris 20%). Seis de siete cartas pasan de cero anuncios a un número positivo; Pequeño Torbellino mantiene cero. No prueba que los efectos sean malos o buenos.
- [Regresión V2.1.4](v214-reglas-antiguas-regression.json): ocho duelos, cero incidencias. Corrección en `presets/assisted-links-v214.js`.
- [Configuración masiva](full-calibration-config.json): hasta 59.400 duelos, 11 trabajos, 20 variantes, 10 semillas de entrenamiento, 30 independientes de validación, ambos asientos y 10 rivales. Ejecución 46563880201 congelada en V2.1.3. No confundir datos de referencia con resultados completos. Las recomendaciones individuales necesitan torneo conjunto con motor corregido; no aplicar automáticamente ni cambiar efectos sin evidencia causal.
