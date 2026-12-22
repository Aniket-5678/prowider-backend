
import mongoose from "mongoose";

const rotationSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
      unique: true,
    },

    lastAssignedIndex: {
      type: Number,
      default: -1,
      min: -1,
    },

    totalAllocations: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

const Rotation = mongoose.model("Rotation", rotationSchema);

export default Rotation;
