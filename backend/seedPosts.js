import mongoose from "mongoose";
import dotenv from "dotenv";
import Post from "./models/post.model.js"; // adjust path if needed
import User from "./models/user.model.js"; // for linking posts to users

dotenv.config();

const MONGO_URI = process.env.MONGO_URI;

const connectDB = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("MongoDB connected");
  } catch (error) {
    console.log("MongoDB connection error:", error.message);
    process.exit(1);
  }
};

const seedPosts = async () => {
  try {
    // Optional: remove old posts
    await Post.deleteMany({});
    
    // Fetch some users to associate posts
    const users = await User.find({});
    if (users.length === 0) {
      console.log("No users found. Create at least one user first.");
      return;
    }

    const postsData = [
      {
        content: "Hello world! This is my first post!",
        author: users[0]._id,
      },
      {
        content: "Learning MERN stack is fun 😎",
        author: users[0]._id,
      },
      {
        content: "Anyone here likes React Query?",
        author: users[0]._id,
      },
    ];

    await Post.insertMany(postsData);
    console.log("Posts seeded successfully!");
    process.exit(0);
  } catch (error) {
    console.log("Error seeding posts:", error.message);
    process.exit(1);
  }
};

connectDB().then(seedPosts);
