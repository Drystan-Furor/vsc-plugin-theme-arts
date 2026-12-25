FROM mcr.microsoft.com/playwright:v1.62.1-noble
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY tsconfig.json ./
COPY src/ src/
COPY integration/editor.e2e.cjs integration/
RUN npm run compile
USER pwuser
CMD ["node", "--test", "integration/editor.e2e.cjs"]
