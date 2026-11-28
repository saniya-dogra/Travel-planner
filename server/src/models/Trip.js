import mongoose from "mongoose";

const activitySchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  date: {
    type: String,
    required: true
  },
  time: {
    type: String,
    default: "09:00"
  },
  location: {
    type: String,
    default: ""
  },
  estimatedCost: {
    type: Number,
    min: 0,
    default: 0
  },
  actualCost: {
    type: Number,
    min: 0,
    default: 0
  },
  notes: {
    type: String,
    default: ""
  }
}, { timestamps: true });

const destinationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  address: {
    type: String,
    default: ""
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 0
  },
  notes: {
    type: String,
    default: ""
  },
  lat: Number,
  lng: Number
}, { timestamps: true });

const tripSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  destination: {
    type: String,
    required: true,
    trim: true
  },
  startDate: {
    type: String,
    required: true
  },
  endDate: {
    type: String,
    required: true
  },
  budget: {
    type: Number,
    min: 0,
    default: 0
  },
  destinations: [destinationSchema],
  activities: [activitySchema]
}, { timestamps: true });

export default mongoose.model("Trip", tripSchema);
