import { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost:5000";

const CATEGORIES = ["India", "Technology", "Science", "Finance", "Sports", "Health", "World"];

// Clean bookmark SVG icon (outline → filled when saved)
function BookmarkIcon({ filled }) {
  return filled ? (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="#dc2626">
      <path d="M5 3a2 2 0 0 0-2 2v16l9-4 9 4V5a2 2 0 0 0-2-2H5z" />
    </svg>
  ) : (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );
}

export default function App() {
  const [page, setPage] = useState("home");
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [userEmail, setUserEmail] = useState(() => localStorage.getItem("userEmail") || "");

  const [articles, setArticles] = useState([]);
  const [loadingNews, setLoadingNews] = useState(false);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("India");

  const [summaries, setSummaries] = useState({});
  const [loadingSummary, setLoadingSummary] = useState({});
  const [savedIds, setSavedIds] = useState(new Set());
  const [saved, setSaved] = useState([]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  useEffect(() => {
    fetchNews("India");
  }, []);

  useEffect(() => {
    if (page === "library") fetchSaved();
  }, [page]);

  async function fetchNews(query) {
    setLoadingNews(true);
    setArticles([]);
    try {
      const res = await axios.get(`${API}/news?q=${query}`);
      const clean = res.data.filter((a) => a.title && a.title !== "[Removed]");
      setArticles(clean);
    } catch {
      alert("Failed to load news. Is your backend running?");
    }
    setLoadingNews(false);
  }

  function handleCategory(cat) {
    setActiveCategory(cat);
    setSearch("");
    fetchNews(cat);
  }

  function handleSearch() {
    if (!search.trim()) return;
    setActiveCategory("");
    fetchNews(search.trim());
  }

  async function getSummary(article, index) {
    if (summaries[index]) return;
    setLoadingSummary((prev) => ({ ...prev, [index]: true }));
    try {
      const res = await axios.post(`${API}/summarize`, {
        title: article.title,
        text: `${article.title}. ${article.description || ""} ${article.content || ""}`,
      });
      setSummaries((prev) => ({ ...prev, [index]: res.data.summary }));
    } catch {
      setSummaries((prev) => ({ ...prev, [index]: "Could not generate summary." }));
    }
    setLoadingSummary((prev) => ({ ...prev, [index]: false }));
  }

  async function saveArticle(article, index) {
    if (!token) { setPage("login"); return; }
    if (savedIds.has(index)) return;
    try {
      await axios.post(
        `${API}/articles`,
        {
          title: article.title,
          content: article.description || article.title,
          summary: summaries[index] || "",
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSavedIds((prev) => new Set([...prev, index]));
    } catch {
      alert("Could not save article.");
    }
  }

  async function fetchSaved() {
    try {
      const res = await axios.get(`${API}/articles`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSaved(res.data);
    } catch {
      alert("Could not load saved articles.");
    }
  }

  async function login() {
    setLoginError("");
    try {
      const res = await axios.post(`${API}/login`, { email, password });
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("userEmail", res.data.email);
      setToken(res.data.token);
      setUserEmail(res.data.email);
      setPage("home");
    } catch (e) {
      setLoginError(e.response?.data?.error || "Login failed");
    }
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("userEmail");
    setToken("");
    setUserEmail("");
    setSavedIds(new Set());
    setPage("home");
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* NAVBAR */}
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">
          Nova<span className="text-red-600">News</span>
        </h1>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setPage("home")}
            className={`px-4 py-1.5 rounded-full text-sm border transition ${
              page === "home"
                ? "bg-gray-900 text-white border-gray-900"
                : "text-gray-600 border-gray-300 hover:bg-gray-100"
            }`}
          >
            Home
          </button>
          <button
            onClick={() => (token ? setPage("library") : setPage("login"))}
            className={`px-4 py-1.5 rounded-full text-sm border transition ${
              page === "library"
                ? "bg-red-600 text-white border-red-600"
                : "text-red-600 border-red-300 hover:bg-red-50"
            }`}
          >
            My Library
          </button>
          {token ? (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">{userEmail}</span>
              <button onClick={logout} className="text-sm text-gray-400 underline">Logout</button>
            </div>
          ) : (
            <button onClick={() => setPage("login")} className="text-sm text-gray-500 underline">
              Sign in
            </button>
          )}
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 py-8">

        {/* ── HOME PAGE ── */}
        {page === "home" && (
          <div>
            {/* Search bar */}
            <div className="flex gap-2 mb-4">
              <input
                className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-sm outline-none focus:border-gray-400"
                placeholder="Search any topic..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
              <button
                onClick={handleSearch}
                className="bg-gray-900 text-white px-5 py-2 rounded-lg text-sm hover:bg-gray-700 transition"
              >
                Search
              </button>
            </div>

            {/* Category filter buttons */}
            <div className="flex gap-2 flex-wrap mb-6">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => handleCategory(cat)}
                  className={`px-4 py-1.5 rounded-full text-sm border transition ${
                    activeCategory === cat
                      ? "bg-red-600 text-white border-red-600"
                      : "bg-white text-gray-600 border-gray-300 hover:border-red-300 hover:text-red-600"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* News grid */}
            {loadingNews ? (
              <p className="text-center text-gray-400 py-20 text-sm">Loading news...</p>
            ) : articles.length === 0 ? (
              <p className="text-center text-gray-400 py-20 text-sm">No articles found.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {articles.map((article, i) => (
                  <div key={i} className="bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col">
                    {article.urlToImage ? (
                      <img
                        src={article.urlToImage}
                        alt=""
                        className="w-full h-40 object-cover"
                        onError={(e) => e.target.remove()}
                      />
                    ) : (
                      <div className="w-full h-40 bg-gray-100 flex items-center justify-center text-4xl">📰</div>
                    )}

                    <div className="p-4 flex flex-col gap-2 flex-1">
                      <p className="text-xs text-red-600 font-semibold uppercase tracking-wide">
                        {article.source?.name}
                      </p>
                      <p className="text-sm font-semibold leading-snug">{article.title}</p>
                      {article.description && (
                        <p className="text-xs text-gray-500 line-clamp-2">{article.description}</p>
                      )}

                      {/* AI Summary box */}
                      {summaries[i] && (
                        <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-xs text-purple-800">
                          <p className="font-semibold mb-1">AI Summary</p>
                          {summaries[i]}
                        </div>
                      )}

                      {/* Buttons row */}
                      <div className="flex gap-2 mt-auto pt-2 flex-wrap items-center">
                        <a
                          href={article.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs bg-gray-900 text-white px-3 py-1.5 rounded-lg hover:bg-gray-700 transition"
                        >
                          Read ↗
                        </a>
                        <button
                          onClick={() => getSummary(article, i)}
                          disabled={loadingSummary[i]}
                          className="text-xs border border-purple-300 text-purple-700 px-3 py-1.5 rounded-lg hover:bg-purple-50 transition disabled:opacity-50"
                        >
                          {loadingSummary[i] ? "Summarizing..." : summaries[i] ? "Summarized ✓" : "AI Summary"}
                        </button>

                        {/* Bookmark icon */}
                        <button
                          onClick={() => saveArticle(article, i)}
                          title={savedIds.has(i) ? "Saved" : "Save to library"}
                          className="ml-auto hover:scale-110 transition-transform"
                        >
                          <BookmarkIcon filled={savedIds.has(i)} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── LIBRARY PAGE ── */}
        {page === "library" && (
          <div>
            <h2 className="text-xl font-bold mb-5">My Library</h2>
            {saved.length === 0 ? (
              <p className="text-gray-400 text-center py-20 text-sm">
                No saved articles yet. Click the bookmark icon on any article to save it.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {saved.map((article) => (
                  <div key={article.id} className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col gap-2">
                    <p className="text-sm font-semibold leading-snug">{article.title}</p>
                    {article.summary && (
                      <p className="text-xs text-purple-800 bg-purple-50 border border-purple-200 rounded-lg p-3">
                        {article.summary}
                      </p>
                    )}
                    <p className="text-xs text-gray-400 mt-auto">
                      {new Date(article.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── LOGIN PAGE ── */}
        {page === "login" && (
          <div className="max-w-sm mx-auto mt-16">
            <h2 className="text-2xl font-bold mb-2">Sign in</h2>
            <p className="text-sm text-gray-500 mb-6">Sign in to save articles to your library.</p>
            {loginError && <p className="text-red-500 text-sm mb-4">{loginError}</p>}
            <input
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm mb-3 outline-none focus:border-gray-400"
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <input
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm mb-5 outline-none focus:border-gray-400"
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && login()}
            />
            <button
              onClick={login}
              className="w-full bg-gray-900 text-white py-2 rounded-lg text-sm hover:bg-gray-700 transition"
            >
              Sign in
            </button>
            <button
              onClick={() => setPage("home")}
              className="w-full mt-3 text-sm text-gray-400 underline"
            >
              Back to Home
            </button>
          </div>
        )}

      </div>
    </div>
  );
}