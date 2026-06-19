FROM postgres:15-alpine

# Copiar el script SQL de inicialización
# Docker ejecuta automáticamente cualquier script .sql en este directorio al crear el volumen por primera vez.
COPY backend/database.sql /docker-entrypoint-initdb.d/init.sql
