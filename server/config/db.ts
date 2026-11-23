import mongoose from "mongoose";

const connectDB = async () => {
    mongoose.connection.on("connected", () => {
        console.log("MONGO_DB connected successfully");
    });
    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
        throw new Error("MONGO_URI environment variable is not configured");
    }

    await mongoose.connect(mongoUri);
}

export default connectDB;