# Toutou sur le NAS

Toutou, l'application de tâches, hébergée chez vous sur votre NAS au lieu de Claude.
Les tâches sont enregistrées dans un simple fichier (`data/toutou.json`) sur le NAS,
avec une copie de sauvegarde automatique chaque jour (les 30 derniers jours sont gardés).

```
public/            → l'application (la même qu'avant)
server.mjs         → petit serveur qui sert l'appli et enregistre les tâches
Dockerfile
docker-compose.yml → pour lancer le tout sur le NAS
data/              → VOS DONNÉES (créé sur le NAS, jamais envoyé sur GitHub)
```

## 1. Installer sur le NAS (Synology, avec Container Manager)

1. **Centre de paquets** → installez **Container Manager**.
2. Avec **File Station**, créez le dossier `docker/toutou` et copiez-y tout ce projet.
3. Copiez votre fichier de tâches `toutou.json` dans `docker/toutou/data/`.
   (Sans ce fichier, Toutou démarre vide.)
4. Ouvrez `docker-compose.yml` avec l'éditeur de texte de DSM et **changez le mot de passe**
   `TOUTOU_PASSWORD=change-moi`.
5. **Container Manager → Projet → Créer** → nom `toutou`, chemin `docker/toutou`,
   « Utiliser le docker-compose.yml existant » → *Suivant* → *Terminé*.
6. Ouvrez `http://IP-DU-NAS:8080` (par exemple `http://192.168.1.20:8080`).
   Le navigateur demande un identifiant : tapez n'importe quel nom et votre mot de passe.

> QNAP (Container Station), TrueNAS, Unraid, OpenMediaVault… : même principe,
> créez une « application / stack » à partir de `docker-compose.yml`.
> En ligne de commande : `docker compose up -d --build`.

## 2. L'avoir comme une appli sur le téléphone

Ouvrez l'adresse dans le navigateur du téléphone, puis
**Android (Chrome)** : menu ⋮ → *Ajouter à l'écran d'accueil* ;
**iPhone (Safari)** : bouton Partager → *Sur l'écran d'accueil*.

## 3. Y accéder hors de la maison (facultatif)

Le plus sûr, **sans rien ouvrir sur Internet** : installez **Tailscale** sur le NAS
(Centre de paquets) et sur le téléphone. Toutou est alors joignable partout, à
l'adresse Tailscale du NAS (`http://nom-du-nas:8080`).

Autre solution (Synology) : *Panneau de configuration → Accès externe → DDNS*
(adresse `xxx.synology.me`), puis *Portail de connexion → Avancé → Proxy inversé*
vers `localhost:8080`, avec un certificat Let's Encrypt (HTTPS obligatoire dans ce cas,
sinon le mot de passe circule en clair).

## 4. « Claude propose des étapes » (facultatif)

Ce bouton utilisait Claude directement dans l'artefact. Sur le NAS, il faut une clé API
Anthropic (payante à l'usage, quelques centimes par mois pour cet usage) :
créez-la sur <https://platform.claude.com>, puis dans `docker-compose.yml` enlevez le `#`
devant `ANTHROPIC_API_KEY=` et collez la clé. Relancez le projet.
Sans clé, le bouton est simplement masqué ; tout le reste fonctionne.

## Sauvegardes et export

- Copies automatiques : `data/sauvegardes/toutou-AAAA-MM-JJ.json`.
- Export à la demande : ouvrez `http://IP-DU-NAS:8080/api/export`.
- Pour restaurer : arrêtez le projet, remplacez `data/toutou.json` par une sauvegarde, relancez.

## Mettre à jour l'appli

Remplacez les fichiers (sauf `data/`), puis dans Container Manager :
*Projet → toutou → Action → Construire* (ou `docker compose up -d --build`).
