#!/usr/bin/env bash
# À lancer UNE SEULE FOIS, sur ton PC. Crée la clé qui signe l'appli Android et la donne à GitHub.
# Toutes les versions doivent être signées avec la même clé, sinon Android refuse la mise à jour.
set -euo pipefail
D="$HOME/planner-cle-android"; DEPOT="Fram-sudo/planner"
command -v gh >/dev/null && command -v openssl >/dev/null || { echo "Il faut gh et openssl : sudo pacman -S --needed github-cli openssl"; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "Connecte-toi d'abord : gh auth login"; exit 1; }
if [ ! -f "$D/cle.p12" ]; then
  mkdir -p "$D"; chmod 700 "$D"; umask 077
  openssl rand -hex 24 > "$D/mot-de-passe.txt"
  openssl req -x509 -newkey rsa:3072 -sha256 -days 18250 -nodes -subj "/CN=Planner" -keyout "$D/k.pem" -out "$D/c.pem" 2>/dev/null
  openssl pkcs12 -export -name planner -inkey "$D/k.pem" -in "$D/c.pem" -out "$D/cle.p12" -passout "file:$D/mot-de-passe.txt"
  rm -f "$D/k.pem" "$D/c.pem"
fi
base64 < "$D/cle.p12" | tr -d '\n' | gh secret set ANDROID_CLE -R "$DEPOT"
tr -d '\n' < "$D/mot-de-passe.txt" | gh secret set ANDROID_MDP -R "$DEPOT"
echo
echo "C'est bon, GitHub peut signer l'appli."
echo "Range maintenant le contenu de $D dans KeePassXC (cle.p12 et mot-de-passe.txt), puis supprime ce dossier."
echo "Si tu perds cette clé, il faudra désinstaller l'appli pour installer les versions suivantes."
