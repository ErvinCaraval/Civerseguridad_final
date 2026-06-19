FROM node:20-alpine

# Instalar Python 3 nativamente en el contenedor
RUN apk add --no-cache python3

WORKDIR /app

# Copiar archivos de dependencias de Node
COPY backend/package*.json ./backend/

# Instalar dependencias para producción
WORKDIR /app/backend
RUN npm ci --only=production

# Regresar a la raíz del contenedor
WORKDIR /app

# Copiar el código fuente del backend y los algoritmos Python
COPY backend/ ./backend/
COPY python_algorithms/ ./python_algorithms/
COPY data/ ./data/

# Configurar variables de entorno globales
ENV NODE_ENV=production
ENV PYTHON_CMD=python3
ENV PORT=3000

# Exponer el puerto de la API
EXPOSE 3000

# Comando de inicio
WORKDIR /app/backend
CMD ["npm", "start"]
