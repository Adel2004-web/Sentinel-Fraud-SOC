# Image Node.js pour React
FROM node:18-slim

WORKDIR /app

# Copie des fichiers de configuration npm
COPY package*.json ./

# Installation des modules (ceci sera mis en cache par Docker)
RUN npm install

# Copie du reste du code React
COPY . .

# Exposition du port React
EXPOSE 3000

# Lancement de l'application
CMD ["npm", "start"]