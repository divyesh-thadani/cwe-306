FROM node:20-alpine
WORKDIR /lab
COPY app/package*.json /lab/app/
RUN cd /lab/app && npm install
COPY app /lab/app
COPY docs /lab/docs
WORKDIR /lab/app
EXPOSE 3000
CMD ["npm", "start"]
