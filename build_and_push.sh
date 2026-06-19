#!/bin/bash
set -e

echo "=========================================="
echo "   Script de Publicación Docker Hub       "
echo "=========================================="
echo ""

# Solicitar credenciales de forma segura
read -p "Ingresa tu usuario de Docker Hub: " DOCKER_USERNAME
echo -n "Ingresa tu contraseña (o Access Token) de Docker Hub: "
read -s DOCKER_PASSWORD
echo ""
echo ""

echo "=> Iniciando sesión en Docker Hub..."
echo "$DOCKER_PASSWORD" | docker login --username "$DOCKER_USERNAME" --password-stdin
echo ""

echo "=> Construyendo imágenes localmente..."

echo "-> 1/3: Construyendo Base de Datos..."
docker build -t "$DOCKER_USERNAME/riego-db:latest" -f database/Dockerfile .

echo "-> 2/3: Construyendo Backend (Node.js + Python)..."
docker build -t "$DOCKER_USERNAME/riego-backend:latest" -f backend/Dockerfile .

echo "-> 3/3: Construyendo Frontend (Nginx)..."
docker build -t "$DOCKER_USERNAME/riego-frontend:latest" -f frontend/Dockerfile .

echo ""
echo "=> Subiendo imágenes a Docker Hub (Push)..."
docker push "$DOCKER_USERNAME/riego-db:latest"
docker push "$DOCKER_USERNAME/riego-backend:latest"
docker push "$DOCKER_USERNAME/riego-frontend:latest"

echo ""
echo "=========================================="
echo "¡Publicación completada exitosamente!"
echo "Tus imágenes ya son públicas. Cualquiera puede levantar tu proyecto usando:"
echo "DOCKER_USERNAME=$DOCKER_USERNAME docker compose up -d"
echo "=========================================="
