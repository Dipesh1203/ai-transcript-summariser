import express from "express";
import cors from "cors";
import multer from "multer";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import Groq from "groq-sdk";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import fs from "fs";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const port = process.env.PORT || 3001;

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || "your-groq-api-key-here",
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = join(__dirname, "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER || "your-email@gmail.com",
    pass: process.env.EMAIL_PASS || "your-app-password",
  },
});

app.post(
  "/api/upload-transcript",
  upload.single("transcript"),
  async (req, res) => {
    try {
      if (req.file) {
        const filePath = req.file.path;
        const content = fs.readFileSync(filePath, "utf8");
        fs.unlinkSync(filePath);
        res.json({ success: true, content });
      } else if (req.body.content) {
        res.json({ success: true, content: req.body.content });
      } else {
        res.status(400).json({ success: false, error: "No content provided" });
      }
    } catch (error) {
      console.error("Error processing transcript:", error);
      res
        .status(500)
        .json({ success: false, error: "Failed to process transcript" });
    }
  }
);

app.post("/api/generate-summary", async (req, res) => {
  try {
    const { transcript, prompt } = req.body;

    if (!transcript || !prompt) {
      return res
        .status(400)
        .json({ success: false, error: "Transcript and prompt are required" });
    }

    const completion = await groq.chat.completions.create({
      model: "llama3-70b-8192",
      messages: [
        {
          role: "system",
          content:
            "You are an AI assistant that specializes in summarizing meeting transcripts and notes. Follow the user's specific instructions for formatting and content focus.",
        },
        {
          role: "user",
          content: `Please process this meeting transcript according to these instructions: "${prompt}"\n\nTranscript:\n${transcript}`,
        },
      ],
      max_tokens: 2000,
      temperature: 0.3,
    });

    const summary = completion.choices[0].message.content;
    res.json({ success: true, summary });
  } catch (error) {
    console.error("Error generating summary:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to generate summary",
    });
  }
});

app.post("/api/send-email", async (req, res) => {
  try {
    const { recipients, subject, summary } = req.body;

    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return res
        .status(400)
        .json({ success: false, error: "Recipients are required" });
    }

    const mailOptions = {
      from: process.env.EMAIL_USER || "your-email@gmail.com",
      to: recipients.join(", "),
      subject: subject || "Meeting Summary",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333; border-bottom: 2px solid #3b82f6; padding-bottom: 10px;">
            Meeting Summary
          </h2>
          <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <pre style="white-space: pre-wrap; font-family: inherit; margin: 0;">${summary}</pre>
          </div>
          <p style="color: #666; font-size: 14px; margin-top: 30px;">
            This summary was generated using AI-powered meeting notes summarizer.
          </p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    res.json({ success: true, message: "Email sent successfully" });
  } catch (error) {
    console.error("Error sending email:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to send email",
    });
  }
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
  console.log("Make sure to set the following environment variables:");
  console.log("- OPENAI_API_KEY: Your OpenAI API key");
  console.log("- EMAIL_USER: Your Gmail address");
  console.log("- EMAIL_PASS: Your Gmail app password");
});
