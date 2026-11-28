# Travel Planner

A full-stack travel planner built with React, Express, Node.js and MongoDB.

## Features

- Create trips and manage destinations
- Daily itinerary timeline with estimated and actual costs
- Server-calculated budget totals and progress
- Destination notes and ratings
- Map panel with Google Maps integration
- Travel Assistant chatbot
- Smart Itinerary Generator

## Tech Stack

- Frontend: React.js, Vite, CSS
- Backend: Node.js, Express.js
- Database: MongoDB, Mongoose
- Maps: Google Maps Embed API

## Run Locally

1. Install Node.js 20+.
2. Configure the environment variables in `server/.env`.
3. Install dependencies:

   ```bash
   npm install
   npm --prefix server install
   npm --prefix client install
   ```

4. Start the application:

   ```bash
   npm run dev
   ```

5. Open http://localhost:5173

Backend runs at http://localhost:5000.

## Environment Variables

- `PORT`: Backend port
- `MONGO_URI`: MongoDB connection string
- `GOOGLE_MAPS_API_KEY`: Google Maps API key

The application supports demo in-memory data when MongoDB is not connected.

## API Endpoints

- GET `/api/trips`
- POST `/api/trips`
- GET `/api/trips/:id`
- PATCH `/api/trips/:id`
- POST `/api/trips/:id/destinations`
- POST `/api/trips/:id/activities`
- PATCH `/api/trips/:id/activities/:activityId`
- DELETE `/api/trips/:id/activities/:activityId`
- POST `/api/assistant/chat`
- POST `/api/assistant/itinerary`

Budget calculations are performed on the backend using estimated and actual activity costs.
