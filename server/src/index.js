import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import Trip from "./models/Trip.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

let memoryTrips = [
  {
    _id: "demo-trip",
    name: "Weekend in Srinagar",
    destination: "Srinagar, Kashmir",
    startDate: "2026-12-05",
    endDate: "2026-12-07",
    budget: 15000,
    destinations: [
      {
        _id: "d1",
        name: "Dal Lake",
        address: "Srinagar, Jammu and Kashmir",
        rating: 4.8,
        notes: "Shikara ride at sunset",
        lat: 34.0837,
        lng: 74.7973
      },
      {
        _id: "d2",
        name: "Mughal Gardens",
        address: "Srinagar, Jammu and Kashmir",
        rating: 4.6,
        notes: "Visit in the morning",
        lat: 34.0946,
        lng: 74.8830
      }
    ],
    activities: [
      {
        _id: "a1",
        title: "Shikara ride",
        date: "2026-12-05",
        time: "17:00",
        location: "Dal Lake",
        estimatedCost: 1500,
        actualCost: 1200,
        notes: "Sunset ride"
      },
      {
        _id: "a2",
        title: "Garden visit",
        date: "2026-12-06",
        time: "10:00",
        location: "Mughal Gardens",
        estimatedCost: 500,
        actualCost: 0,
        notes: ""
      }
    ]
  }
];

const useDb = () => mongoose.connection.readyState === 1;
const generateId = () => Math.random().toString(36).slice(2, 10);

const calculateBudget = (trip) => {
  const estimated = trip.activities.reduce(
    (sum, activity) => sum + Number(activity.estimatedCost || 0),
    0
  );
  const actual = trip.activities.reduce(
    (sum, activity) => sum + Number(activity.actualCost || 0),
    0
  );
  const budget = Number(trip.budget || 0);

  return {
    estimated,
    actual,
    budget,
    remaining: budget - actual,
    percentUsed: budget
      ? Math.min(100, Math.round((actual / budget) * 100))
      : 0
  };
};

const serialize = (trip) => {
  const value = trip.toObject ? trip.toObject() : trip;
  return { ...value, budgetSummary: calculateBudget(value) };
};

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/config", (_req, res) => {
  res.json({
    googleMapsEnabled: Boolean(process.env.GOOGLE_MAPS_API_KEY),
    googleMapsKey: process.env.GOOGLE_MAPS_API_KEY || ""
  });
});

app.get("/api/trips", async (_req, res) => {
  const trips = useDb()
    ? await Trip.find().sort({ updatedAt: -1 })
    : memoryTrips;
  res.json(trips.map(serialize));
});

app.post("/api/trips", async (req, res) => {
  const { name, destination, startDate, endDate, budget } = req.body;

  if (!name || !destination || !startDate || !endDate) {
    return res.status(400).json({
      message: "Name, destination and dates are required."
    });
  }

  if (new Date(endDate) < new Date(startDate)) {
    return res.status(400).json({
      message: "End date cannot be before start date."
    });
  }

  const data = {
    name,
    destination,
    startDate,
    endDate,
    budget: Math.max(0, Number(budget || 0)),
    destinations: [],
    activities: []
  };

  const trip = useDb()
    ? await Trip.create(data)
    : { _id: generateId(), ...data };

  if (!useDb()) memoryTrips.unshift(trip);
  res.status(201).json(serialize(trip));
});

app.get("/api/trips/:id", async (req, res) => {
  const trip = useDb()
    ? await Trip.findById(req.params.id)
    : memoryTrips.find(t => t._id === req.params.id);

  if (!trip) {
    return res.status(404).json({ message: "Trip not found." });
  }

  res.json(serialize(trip));
});

app.patch("/api/trips/:id", async (req, res) => {
  const allowed = ["name", "destination", "startDate", "endDate", "budget"];
  const updates = Object.fromEntries(
    Object.entries(req.body).filter(([key]) => allowed.includes(key))
  );

  const trip = useDb()
    ? await Trip.findByIdAndUpdate(req.params.id, updates, {
        new: true,
        runValidators: true
      })
    : memoryTrips.find(t => t._id === req.params.id);

  if (!trip) {
    return res.status(404).json({ message: "Trip not found." });
  }

  if (!useDb()) Object.assign(trip, updates);
  res.json(serialize(trip));
});

app.post("/api/trips/:id/destinations", async (req, res) => {
  const { name, address = "", rating = 0, notes = "", lat, lng } = req.body;

  if (!name?.trim()) {
    return res.status(400).json({ message: "Destination name is required." });
  }

  const numericRating = Number(rating);
  if (!Number.isFinite(numericRating) || numericRating < 0 || numericRating > 5) {
    return res.status(400).json({ message: "Rating must be between 0 and 5." });
  }

  const destination = {
    _id: generateId(),
    name,
    address,
    rating: numericRating,
    notes,
    lat,
    lng
  };

  let trip;
  if (useDb()) {
    trip = await Trip.findById(req.params.id);
    if (trip) {
      trip.destinations.push(destination);
      await trip.save();
    }
  } else {
    trip = memoryTrips.find(t => t._id === req.params.id);
    if (trip) trip.destinations.push(destination);
  }

  if (!trip) {
    return res.status(404).json({ message: "Trip not found." });
  }

  res.status(201).json(serialize(trip));
});

app.post("/api/trips/:id/activities", async (req, res) => {
  const {
    title,
    date,
    time = "09:00",
    location = "",
    estimatedCost = 0,
    actualCost = 0,
    notes = ""
  } = req.body;

  if (!title?.trim() || !date) {
    return res.status(400).json({
      message: "Activity title and date are required."
    });
  }

  if ([estimatedCost, actualCost].some(
    value => !Number.isFinite(Number(value)) || Number(value) < 0
  )) {
    return res.status(400).json({
      message: "Costs must be valid non-negative numbers."
    });
  }

  const activity = {
    _id: generateId(),
    title,
    date,
    time,
    location,
    estimatedCost: Number(estimatedCost),
    actualCost: Number(actualCost),
    notes
  };

  let trip;
  if (useDb()) {
    trip = await Trip.findById(req.params.id);
    if (trip) {
      trip.activities.push(activity);
      await trip.save();
    }
  } else {
    trip = memoryTrips.find(t => t._id === req.params.id);
    if (trip) trip.activities.push(activity);
  }

  if (!trip) {
    return res.status(404).json({ message: "Trip not found." });
  }

  res.status(201).json(serialize(trip));
});

app.patch("/api/trips/:id/activities/:activityId", async (req, res) => {
  let trip;

  if (useDb()) {
    trip = await Trip.findById(req.params.id);
    const activity = trip?.activities.id(req.params.activityId);

    if (activity) {
      if (
        req.body.actualCost !== undefined &&
        (!Number.isFinite(Number(req.body.actualCost)) ||
          Number(req.body.actualCost) < 0)
      ) {
        return res.status(400).json({
          message: "Actual cost must be a non-negative number."
        });
      }
      Object.assign(activity, req.body);
    }
    if (trip) await trip.save();
  } else {
    trip = memoryTrips.find(t => t._id === req.params.id);
    const activity = trip?.activities.find(
      a => a._id === req.params.activityId
    );

    if (activity) {
      if (
        req.body.actualCost !== undefined &&
        (!Number.isFinite(Number(req.body.actualCost)) ||
          Number(req.body.actualCost) < 0)
      ) {
        return res.status(400).json({
          message: "Actual cost must be a non-negative number."
        });
      }
      Object.assign(activity, req.body);
    }
  }

  if (!trip) {
    return res.status(404).json({ message: "Trip not found." });
  }

  res.json(serialize(trip));
});

app.delete("/api/trips/:id/activities/:activityId", async (req, res) => {
  let trip;

  if (useDb()) {
    trip = await Trip.findById(req.params.id);
    trip?.activities.id(req.params.activityId)?.deleteOne();
    if (trip) await trip.save();
  } else {
    trip = memoryTrips.find(t => t._id === req.params.id);
    if (trip) {
      trip.activities = trip.activities.filter(
        a => a._id !== req.params.activityId
      );
    }
  }

  if (!trip) {
    return res.status(404).json({ message: "Trip not found." });
  }

  res.json(serialize(trip));
});

app.post("/api/assistant/chat", (req, res) => {
  const question = String(req.body.message || "").trim();

  if (!question) {
    return res.status(400).json({ message: "Please enter a question." });
  }

  res.json({
    reply: `For ${req.body.destination || "your trip"}, I'd suggest checking travel time, opening hours and local conditions before you go. Add the places you like to your itinerary, then compare estimated and actual costs. (Demo assistant response to: "${question}")`
  });
});

app.post("/api/assistant/itinerary", (req, res) => {
  const {
    destination = "your destination",
    days = 2,
    interests = "sightseeing"
  } = req.body;

  const count = Math.max(1, Math.min(7, Number(days) || 2));
  const plan = Array.from({ length: count }, (_, index) => ({
    day: index + 1,
    activities: [
      {
        time: "09:00",
        title: `Explore a popular ${interests} spot in ${destination}`
      },
      {
        time: "13:00",
        title: "Lunch at a well-reviewed local restaurant"
      },
      {
        time: "16:00",
        title: "Visit a nearby attraction"
      }
    ]
  }));

  res.json({
    destination,
    days: count,
    plan,
    note: "Demo suggestions. Verify locations, hours and travel details before your trip."
  });
});

const PORT = process.env.PORT || 5000;

if (process.env.MONGO_URI) {
  mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB connected"))
    .catch(err => console.error("MongoDB connection failed:", err.message));
}

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});
