# Kegtron

Suivez vos fûts de bière [Kegtron](https://www.home-assistant.io/integrations/kegtron/) dans Gladys : volume restant, volume servi et état du fût, pour chaque port.

## Fonctionnement

Un Kegtron ne parle que Bluetooth LE, hors de portée du conteneur de l'intégration. Une **passerelle locale** (relais Bluetooth ESP32, Raspberry Pi...) décode les annonces du Kegtron et envoie les mesures à un webhook de l'intégration, qui crée un appareil par port de fût. Tout reste sur votre réseau, hors le relais du webhook.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Kegtron** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur.

## Configuration

1. Le webhook passe par **Gladys Plus** : collez votre clé d'API Open API Gladys Plus dans le bloc « Webhooks Gladys Plus » de l'onglet Configuration. Gladys affiche l'URL publique du webhook `readings`.
2. Réglez le **seuil de fût presque vide** (10 % par défaut) : en dessous, le fût est « low ».
3. Configurez votre passerelle pour envoyer les mesures en POST à cette URL, en JSON et en millilitres (une mesure, ou `{ "readings": [...] }`) :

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

`name` et `size_ml` sont facultatifs (`size_ml` vaut `start_ml` par défaut). Le volume restant est `start_ml - dispensed_ml`.

## Utilisation

La première mesure d'un port fait apparaître le fût dans l'onglet **Découverte**. Chaque fût a : volume restant, volume servi, taille du fût (ml), pourcentage restant et état (`ok`, `low`, `empty`).

## Scènes et tableaux de bord

- **Déclencheurs** : _Bière servie_ (`keg_poured`), _Fût bientôt vide_ (`keg_low`) et _Fût vide_ (`keg_empty`), un événement par changement, avec le nom du fût, le volume restant et le pourcentage en variables.
- **Action** : _Lire l'état d'un fût_ (`get_keg_status`) renvoie le volume restant, le volume servi, le pourcentage et l'état.
- **Widget** : _Fûts_ affiche une jauge en direct et une ligne d'état par fût.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-kegtron/issues).
