# Use the official Nginx alpine image for a tiny footprint
FROM nginx:alpine

# Copy all static assets to the Nginx html directory
COPY . /usr/share/nginx/html

# Expose port 80 for Cloud Run
EXPOSE 80

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]
