import mongoose from "mongoose";

const connectDB = async () => {
    mongoose.connection.on("connected", () => {
        console.log("MongoDB connected successfully");
    });
    // TODO : Using Env for MongoDB URI
    await mongoose.connect("mongodb://localhost:27017/quick-dine");
}

export default connectDB;