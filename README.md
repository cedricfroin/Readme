# 🐶 Le site de mon toutou

Un petit site web, simple et sans base de données, pour présenter votre chien,
hébergé sur votre NAS.

## Contenu

```
site/
├── index.html     → la page
├── style.css      → l'apparence (thème clair / sombre automatique)
├── app.js         → affiche les infos (pas besoin d'y toucher)
├── config.js      → ✏️ LES INFOS DE VOTRE CHIEN, à modifier
└── photos/        → 📷 déposez vos photos ici
docker-compose.yml → pour lancer le site avec Docker sur le NAS
```

## 1. Personnaliser

1. Copiez vos photos dans `site/photos/` (ex. `rex-plage.jpg`).
2. Ouvrez `site/config.js` avec un éditeur de texte et changez le nom, la race,
   la date de naissance, la description… (l'âge se calcule tout seul).
3. Dans `galerie`, ajoutez une ligne par photo :
   ```js
   { fichier: "photos/rex-plage.jpg", legende: "À la plage" },
   ```

Pour tester sur votre ordinateur : ouvrez simplement `site/index.html` dans votre navigateur.

## 2. Mettre le site sur le NAS

### Option A — Synology avec Web Station (le plus simple)

1. **Centre de paquets** → installez **Web Station**.
2. Un dossier partagé `web` est créé. Copiez **le contenu** du dossier `site/`
   dedans (via File Station ou le partage réseau `\\NAS\web`).
3. Ouvrez `http://IP-DU-NAS/` dans votre navigateur. 🎉

### Option B — Docker (Synology Container Manager, QNAP, TrueNAS, Unraid…)

1. Copiez ce dossier entier sur le NAS (ex. `/volume1/docker/toutou`).
2. **Synology** : Container Manager → *Projet* → *Créer* → choisissez ce dossier
   (il détecte `docker-compose.yml`) → *Terminé*.
   **Autres NAS / en SSH** : `cd /chemin/du/dossier && docker compose up -d`
3. Le site est disponible sur `http://IP-DU-NAS:8080`.

Quand vous modifiez `config.js` ou ajoutez des photos, il suffit de rafraîchir
la page : pas besoin de redémarrer quoi que ce soit.

## 3. (Optionnel) Accéder au site depuis Internet

- **Synology** : *Panneau de configuration → Accès externe → DDNS* pour obtenir
  une adresse du type `montoutou.synology.me`, puis *Portail de connexion →
  Avancé → Proxy inversé* pour diriger cette adresse vers le site
  (`localhost:80` ou `localhost:8080`).
- Activez HTTPS gratuitement : *Sécurité → Certificat → Ajouter → Let's Encrypt*.
- Sur votre box Internet, redirigez les ports **80** et **443** vers l'IP du NAS.

> ⚠️ Ouvrir son NAS sur Internet l'expose : gardez DSM/QTS à jour, utilisez un
> mot de passe solide et la double authentification, et n'exposez que le site
> (pas l'interface d'administration). Évitez aussi de publier le numéro de puce
> si le site est public.
