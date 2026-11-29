# HormiCalc: calculadora y presupuesto de hormigón

Funciona sin internet.

## Qué hace
- **15 tipos de elementos**: losa maciza, losa alivianada (nervios y bloques), contrapiso con empedrado, zapata aislada, zapata corrida, columna rectangular y circular, viga o cadena, muro, escalera, pavimento o vereda, replantillo, cisterna, bordillo y volumen directo.
- Vas ingresando medidas y cantidades. **Suma áreas (m²) y volúmenes (m³)** al instante.
- **Volumen a pedir** = neto + **desperdicio por elemento** (3% columnas y vigas, 5% losas, 8% zapatas y replantillo; editable) + **contracción** (2%, editable) + **pérdida por bomba**. Se redondea al medio m³.
- **Presupuesto por resistencia f'c**, con precios editables por m³, **bomba** (por m³ o fija, con mínimo), transporte por viaje, descuento e IVA.
- **Despacho en viajes de mixer** (8 m³, editable).
- **Comparación con hecho en obra**: sacos de cemento, arena, ripio, agua, mano de obra y costo.
- **Bloques y piedra**: bloques de alivianamiento de las losas, piedra bola de los contrapisos, y paredes de bloque (10, 15 o 20 cm) con vanos, mortero, cemento y arena.
- **Proforma en PDF** con los datos de tu empresa y número correlativo, envío por **WhatsApp** y **Excel**.
- Varias cotizaciones guardadas, con opción de copiar una como base.

## Compilar el APK en GitHub
1. Crea un repositorio nuevo, por ejemplo **hormicalc** (público), y sube el contenido de esta carpeta.
2. En Actions toca «set up a workflow yourself», ponle de nombre `compilar-apk.yml` y pega el contenido de **PEGAR_EN_GITHUB_compilar-apk.txt**.
3. Espera el ✓ verde y descarga **HormiCalc-APK**.
