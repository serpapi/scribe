FROM node:26-alpine

# Install Pandoc for base features, and Python/Pip for yt-dlp
RUN apk add --no-cache python3 py3-pip pandoc

# Install initial version of yt-dlp and its dependencies, another install is attempted at runtime
RUN pip install --no-cache-dir --break-system-packages "yt-dlp[default]"

# Set up working directory and Node dependencies
ENV NODE_ENV=production
WORKDIR /app
COPY --chown=node:node ./src ./src
COPY --chown=node:node ./public ./public
COPY --chown=node:node ./*.json .
RUN npm ci --only=production --ignore-scripts
RUN mkdir -p ./books
RUN chmod +x ./src/container.sh

# Run the startup script
EXPOSE 80
ENTRYPOINT ["/app/src/container.sh"]
CMD ["sh"]