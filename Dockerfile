FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN --mount=type=secret,id=roots NODE_EXTRA_CA_CERTS=/run/secrets/roots npm ci --no-audit --no-fund
COPY public public
COPY src src
COPY server server
RUN sed -i '/^const KEYCLOAK_CLIENT_SECRET =/c const KEYCLOAK_CLIENT_SECRET = process.env.KEYCLOAK_CLIENT_SECRET;' server/index.js
RUN GENERATE_SOURCEMAP=false npm run build
RUN mkdir /runtime && cp package-lock.json /runtime/ && node -e "const p=require('./package.json');p.dependencies={axios:p.dependencies.axios,express:p.dependencies.express};delete p.devDependencies;require('fs').writeFileSync('/runtime/package.json',JSON.stringify(p))" && cd /runtime && npm ci --offline --omit=dev --no-audit --no-fund
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production SERVE_UI=true PORT=5000
COPY --from=build /runtime/node_modules node_modules
COPY --from=build /app/server server
COPY --from=build /app/build build
USER node
EXPOSE 5000
CMD ["node","server/index.js"]
