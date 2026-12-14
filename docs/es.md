# Kegtron

Controle sus barriles de cerveza [Kegtron](https://www.home-assistant.io/integrations/kegtron/) en Gladys: volumen restante, volumen servido y estado del barril, por cada puerto.

## Funcionamiento

Un Kegtron solo habla Bluetooth LE, fuera del alcance del contenedor de la integración. Una **pasarela local** (proxy Bluetooth ESP32, Raspberry Pi...) decodifica los anuncios del Kegtron y envía las lecturas a un webhook de la integración, que crea un dispositivo por puerto de barril. Todo queda en su red, salvo el relé del webhook.

## Instalación

1. En Gladys, abra **Integraciones** y la tienda de integraciones externas.
2. Busque **Kegtron** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor.

## Configuración

1. El webhook pasa por **Gladys Plus**: pegue su clave de API abierta de Gladys Plus en el bloque «Webhooks de Gladys Plus» de la pestaña Configuración. Gladys muestra la URL pública del webhook `readings`.
2. Ajuste el **umbral de barril casi vacío** (10 % por defecto): por debajo, el barril está «low».
3. Configure su pasarela para enviar las lecturas por POST a esa URL, en JSON y en mililitros (una lectura, o `{ "readings": [...] }`):

```json
{
  "mac": "aa:bb:cc:dd:ee:ff",
  "port": 1,
  "name": "IPA",
  "size_ml": 19000,
  "start_ml": 19000,
  "dispensed_ml": 2500
}
```

`name` y `size_ml` son opcionales (`size_ml` vale `start_ml` por defecto). El volumen restante es `start_ml - dispensed_ml`.

## Uso

La primera lectura de un puerto hace aparecer el barril en la pestaña **Descubrimiento**. Cada barril tiene: volumen restante, volumen servido, tamaño (ml), porcentaje restante y estado (`ok`, `low`, `empty`).

## Escenas y paneles

- **Disparadores**: _Cerveza servida_ (`keg_poured`), _Barril casi vacío_ (`keg_low`) y _Barril vacío_ (`keg_empty`), un evento por cambio, con el nombre del barril, el volumen restante y el porcentaje como variables.
- **Acción**: _Leer el estado de un barril_ (`get_keg_status`) devuelve el volumen restante, el servido, el porcentaje y el estado.
- **Widget**: _Barriles_ muestra un indicador en vivo y una fila de estado por barril.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-kegtron/issues).
