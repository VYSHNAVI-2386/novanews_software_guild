Tech Stack
Frontend: React + Tailwind CSS
Backend: Node.js + Express
Database: PostgreSQL + Prisma ORM
APIs: News API(for fetching news)
      Gemini API(for summarization)
SETUP:
git clone https://github.com/VYSHNAVI-2386/novanews_software_guild.git
cd novanews

backend setup:
cd backend
npm install
npx prisma migrate dev

.env file in backend should include
PORT=5000
NEWS_API_KEY=your_news_api_key
GEMINI_API_KEY=your_gemini_api_key
DATABASE_URL=your_database_url
JWT_SECRET=your_secret
ADMIN_EMAIL=test@test.com
ADMIN_PASSWORD=password123

npm run dev

frontend setup:
cd frontend
npm install
npm run dev

Open frontend → http://localhost:5173
Backend runs on → http://localhost:5000
