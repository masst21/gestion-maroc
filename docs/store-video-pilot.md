# Pilote magasin réel — non publié

La mire Windows confirme le rendu synthétique seulement. Le pilote ne modifie pas la production.

1. Restaurer une sauvegarde sur une base isolée. Vérifier l'identité de la base et les migrations additives. Ne pas utiliser db push ni les migrations SQLite en production.
2. Installer le candidat serveur Windows, PostgreSQL dédié et FFmpeg libx264 sur un environnement de test. Compte opérateur dédié, ACL privées, réseau privé et comptes caméra lecture seule.
3. Configurer une caméra autorisée côté serveur, vérifier --check. Ne jamais transmettre les identifiants par chat ou dans le dépôt.
4. Tester lecture, arrêt, plein écran natif, coupure/reconnexion, contrôle des rôles et magasin, puis quatre flux, CPU/réseau et Safari iPhone via HTTPS privé. Aucun RTSP public, aucun flux sur Vercel.
5. Valider démarrage automatique, restauration, dépendances de sécurité, signature des installateurs et fonctions commerciales avant publication. Conserver binaires/configuration précédents. Respecter la confidentialité des personnes filmées.

Limites : pas de gestion graphique, ONVIF automatique, PTZ, archives, relais automatique au démarrage, signature ni validation matérielle réelle. Serveur Windows livré en archive avec installateur PowerShell. Aucun déploiement réel automatique.
