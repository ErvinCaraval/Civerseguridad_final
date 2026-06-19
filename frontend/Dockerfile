FROM nginx:alpine

# Eliminar la configuración default de Nginx
RUN rm /etc/nginx/conf.d/default.conf

# Copiar la configuración personalizada del Reverse Proxy
COPY nginx/nginx.conf /etc/nginx/conf.d/default.conf

# Copiar el código estático del Frontend
COPY frontend/ /usr/share/nginx/html/

# Exponer el puerto
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
