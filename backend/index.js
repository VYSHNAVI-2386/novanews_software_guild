import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";

dotenv.config();

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

//AUTH MIDDLEWARE ROUTE IS DEFINED HERE
function requireAuth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1]; // "Bearer <token>"

  if (!token) {
    return res.status(401).json({ error: "Please log in first" });
  }

  try {
    const user = jwt.verify(token, process.env.JWT_SECRET); // verify the token
    req.user = user; // attach user info to request
    next();          // move on to the actual route
  } catch (e) {
    return res.status(401).json({ error: "Invalid token, please log in again" });
  }
}

// LOGIN ROUTE IS DEFINED HERE
app.post("/login", (req, res) => {
  const { email, password } = req.body;

    console.log("Received:", email, password);
    console.log("Expected:", process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);

  if (email !== process.env.ADMIN_EMAIL || password !== process.env.ADMIN_PASSWORD) {
    return res.status(400).json({ error: "Wrong email or password" });
  }

  const token = jwt.sign({ email }, process.env.JWT_SECRET, { expiresIn: "7d" });

  res.json({ token, email });
});

// NEWS ROUTE IS DEFINED HERE
app.get("/news", async (req, res) => {
  const q = req.query.q || "india";
  try {
    const response = await axios.get(
      `https://newsapi.org/v2/everything?q=${q}&sortBy=publishedAt&apiKey=${process.env.NEWS_API_KEY}`
    );
    res.json(response.data.articles);
  } catch (error) {
    console.error(error.response?.data || error.message);
    res.status(500).json({ error: "Failed to fetch news" });
  }
});

// SUMMARIZING + SAVING TO DB THIS FUNCTION IS HELPING ME 
app.post("/summarize", async (req, res) => {
  try {
    const { text, title } = req.body;

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        contents: [{ parts: [{ text: `Summarize this news article in 2-3 sentences:\n${text}` }] }],
      }
    );

    const summary = response.data.candidates[0].content.parts[0].text;

    res.json({ summary });
  } catch (error) {
    console.error("FULL ERROR:", error.response?.data || error.message);
    res.status(500).json({ error: "Failed to summarize" });
  }
});

app.post("/articles", requireAuth, async (req, res) => {
  const { title, content, summary } = req.body;
  try {
    const article = await prisma.article.create({
      data: { title, content, summary },
    });
    res.json(article);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to save article" });
  }
});

// GETTING SAVED ARTICLES
app.get("/articles", requireAuth, async (req, res) => {
  try {
    const articles = await prisma.article.findMany({
      orderBy: { createdAt: "desc" },
    });
    res.json(articles);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch articles" });
  }
});

app.listen(5000, () => {
  console.log("Server running on port 5000");
});