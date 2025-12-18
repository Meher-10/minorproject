import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
  Send,
  Loader2,
  Pause,
  Play,
  Plus,
  Menu,
  LogOut,
  User,
  Home,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { gitaAPI } from "../api/auth";
import { useNavigate } from "react-router-dom";

export default function Chat() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const messagesEndRef = useRef(null);
  const audioRef = useRef(new Audio());
  const [verseLanguages, setVerseLanguages] = useState({});
  const [teluguTranslations, setTeluguTranslations] = useState({});
  const [loadingTeluguFor, setLoadingTeluguFor] = useState(null);
  const textareaRef = useRef(null);
  const [chatHistory, setChatHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [playingVerseId, setPlayingVerseId] = useState(null);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    adjustTextareaHeight();
  }, [question]);

  useEffect(() => {
    if (user) {
      loadChatHistory();
    }
  }, [user]);

  const loadChatHistory = async () => {
    if (!user) return;

    setLoadingHistory(true);
    try {
      const response = await gitaAPI.getChatHistory(0, 20);
      setChatHistory(response.chats || []);
    } catch (error) {
      console.error("Failed to load chat history:", error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const adjustTextareaHeight = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = Math.min(textarea.scrollHeight, 200) + "px";
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim() || loading) return;

    const userQuestion = question.trim();
    setQuestion("");

    // Add user message
    const userMessage = {
      role: "user",
      content: userQuestion,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);

    try {
      const response = await gitaAPI.ask(userQuestion);

      // Add assistant message
      const assistantMessage = {
        role: "assistant",
        content: response.answer,
        contexts: response.contexts,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      // Reload chat history if user is logged in
      if (user) {
        await loadChatHistory();
      }
    } catch (error) {
      console.error("Failed to get answer:", error);

      const errorMessage = {
        role: "assistant",
        content: "I apologize, but I encountered an error. Please try again.",
        timestamp: new Date(),
        isError: true,
      };

      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const loadHistoryItem = async (chatId) => {
    try {
      const chat = await gitaAPI.getChatById(chatId);

      // Convert to messages format
      const userMsg = {
        role: "user",
        content: chat.question,
        timestamp: new Date(chat.created_at),
      };

      const assistantMsg = {
        role: "assistant",
        content: chat.answer,
        contexts: chat.contexts,
        timestamp: new Date(chat.created_at),
      };

      setMessages([userMsg, assistantMsg]);
      setShowSidebar(false);
    } catch (error) {
      console.error("Failed to load chat:", error);
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setTeluguTranslations({});
    setVerseLanguages({});
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const parseChapterVerse = (v) => {
    const ch = parseInt((v?.chapter || "").match(/\d+/)?.[0] || "", 10);
    const m = (v?.verse || "").match(/(\d+)(?:\.(\d+))?$/);
    const verse = m ? parseInt(m[2] || m[1], 10) : NaN;
    return { ch, verse };
  };

  const togglePlayVerse = async (v) => {
    const verseId = v.id;
    const { ch, verse } = parseChapterVerse(v);
    if (!Number.isFinite(ch) || !Number.isFinite(verse)) return;

    const src = `https://cdn.jsdelivr.net/gh/gita/gita@main/data/verse_recitation/${ch}/${verse}.mp3`;
    const audio = audioRef.current;

    // If this verse is currently playing, pause it
    if (playingVerseId === verseId && !audio.paused) {
      audio.pause();
      setPlayingVerseId(null);
      return;
    }

    // If different verse or paused, play it
    if (audio.src !== src) {
      audio.src = src;
    }

    try {
      await audio.play();
      setPlayingVerseId(verseId);
    } catch (e) {
      console.error("Audio play failed:", e);
      setPlayingVerseId(null);
    }
  };

  // Handle audio events
  useEffect(() => {
    const audio = audioRef.current;

    const handleEnded = () => {
      setPlayingVerseId(null);
    };

    const handlePause = () => {
      setPlayingVerseId(null);
    };

    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("pause", handlePause);

    return () => {
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("pause", handlePause);
    };
  }, []);

  const fetchTeluguTranslation = async (verse) => {
    const verseId = verse.id;

    if (teluguTranslations[verseId]) {
      return teluguTranslations[verseId];
    }

    if (verse.telugu) {
      setTeluguTranslations((prev) => ({ ...prev, [verseId]: verse.telugu }));
      return verse.telugu;
    }

    try {
      setLoadingTeluguFor(verseId);
      const response = await gitaAPI.translateToTelugu(
        verseId,
        verse.english,
        verse.hindi
      );
      setTeluguTranslations((prev) => ({
        ...prev,
        [verseId]: response.telugu,
      }));
      return response.telugu;
    } catch (error) {
      console.error("Failed to translate to Telugu:", error);
      return null;
    } finally {
      setLoadingTeluguFor(null);
    }
  };

  const handleVerseLanguageChange = async (verseId, language) => {
    setVerseLanguages((prev) => ({ ...prev, [verseId]: language }));

    // If Telugu is selected and not yet translated, fetch it
    if (language === "telugu") {
      const verse = findVerseById(verseId);
      if (verse && !verse.telugu && !teluguTranslations[verseId]) {
        await fetchTeluguTranslation(verse);
      }
    }
  };

  const findVerseById = (verseId) => {
    for (const msg of messages) {
      if (msg.role === "assistant" && msg.contexts) {
        const verse = msg.contexts.find((v) => v.id === verseId);
        if (verse) return verse;
      }
    }
    return null;
  };

  const stripAnswerLabel = (ans) => ans?.replace(/^\s*Answer:\s*/i, "").trim();

  const suggestedQuestions = [
    "What is karma yoga?",
    "How to overcome fear and anxiety?",
    "What does the Gita say about duty?",
    "How to find inner peace?",
  ];

  return (
    <div className="flex h-screen bg-white text-gray-800">
      {/* Sidebar */}
      <div
        className={`${
          showSidebar ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0 fixed lg:relative z-30 w-64 h-full bg-gray-900 text-white transition-transform duration-300 flex flex-col`}
      >
        <div className="p-4 border-b border-gray-700">
          <button
            onClick={handleNewChat}
            className="w-full flex items-center gap-3 px-4 py-3 bg-gray-800 hover:bg-gray-700 rounded-lg transition"
          >
            <Plus className="h-5 w-5" />
            <span className="font-medium">New Chat</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="text-xs text-gray-400 uppercase font-semibold mb-3">
            Recent Chats
          </div>

          {loadingHistory ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
            </div>
          ) : chatHistory.length > 0 ? (
            <div className="space-y-2">
              {chatHistory.map((chat) => (
                <button
                  key={chat.id}
                  onClick={() => loadHistoryItem(chat.id)}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-gray-800 transition group"
                >
                  <p className="text-sm text-gray-300 line-clamp-2 group-hover:text-white">
                    {chat.question}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(chat.created_at).toLocaleDateString()}
                  </p>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">
              No previous chats yet. Start by asking a question!
            </p>
          )}
        </div>

        <div className="p-4 border-t border-gray-700">
          <div className="space-y-2">
            <button
              onClick={() => navigate("/")}
              className="w-full flex items-center gap-3 px-4 py-2 text-gray-300 hover:bg-gray-800 rounded-lg transition"
            >
              <Home className="h-5 w-5" />
              <span>Home</span>
            </button>

            {user ? (
              <>
                <div className="flex items-center gap-3 px-4 py-2 rounded-lg cursor-pointer hover:bg-gray-800" onClick={() => navigate("/profile")}>
                  <User className="h-5 w-5 text-gray-400" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {user.username}
                    </p>
                    <p className="text-xs text-gray-400 truncate">
                      {user.email}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-2 text-gray-300 hover:bg-gray-800 rounded-lg transition"
                >
                  <LogOut className="h-5 w-5" />
                  <span>Log out</span>
                </button>
              </>
            ) : (
              <button
                onClick={() => navigate("/login")}
                className="w-full px-4 py-2 bg-peacock-600 hover:bg-peacock-700 rounded-lg transition"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Overlay for mobile */}
      {showSidebar && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setShowSidebar(false)}
        />
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-screen">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between">
          <button
            onClick={() => setShowSidebar(!showSidebar)}
            className="lg:hidden p-2 hover:bg-gray-100 rounded-lg"
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex-1 text-center lg:text-left">
            <h1 className="text-xl font-semibold text-gray-800">Gita Vani</h1>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto relative opacity-[1.0]">
          {/* Background Image */}
          <div
            className="fixed inset-0 bg-cover bg-center bg-no-repeat opacity-[0.1] pointer-events-none"
            style={{
              backgroundImage: "url('/images/krishna-arjuna.png')",
              backgroundPosition: "center 20%",
            }}
          />

          {/* Content */}
          <div className="relative z-10">
            {messages.length === 0 ? (
              <div className="max-w-3xl mx-auto px-4 py-12">
                <div className="text-center mb-12">
                  <h2 className="text-4xl font-semibold text-gray-800 mb-4">
                    Welcome to Gita Vani
                  </h2>
                  <p className="text-lg text-gray-600">
                    Ask me anything about life, dharma, and wisdom from the
                    Bhagavad Gita
                  </p>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  {suggestedQuestions.map((q, i) => (
                    <button
                      key={i}
                      onClick={() => setQuestion(q)}
                      className="p-4 bg-gray-50 hover:bg-gray-100 rounded-xl text-left transition border border-gray-200"
                    >
                      <p className="text-gray-700">{q}</p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
                {messages.map((msg, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-3 ${
                      msg.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    {msg.role === "assistant" && (
                      <div className="flex-shrink-0 w-8 h-8 mt-1 bg-peacock-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                        G
                      </div>
                    )}

                    <div
                      className={`${
                        msg.role === "user" ? "max-w-2xl" : "flex-1 max-w-3xl"
                      }`}
                    >
                      {msg.role === "user" ? (
                        <div className="bg-peacock-600 text-white px-5 py-3 rounded-2xl rounded-tr-sm">
                          <p className="text-[15px] leading-relaxed">
                            {msg.content}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {msg.isError ? (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                              <p className="text-sm text-red-700">
                                {msg.content}
                              </p>
                            </div>
                          ) : (
                            <div className="prose prose-lg max-w-none">
                              {stripAnswerLabel(msg.content)
                                .split(/\n\n+/)
                                .map((p, i) => (
                                  <p
                                    key={i}
                                    className="text-gray-800 leading-relaxed mb-4"
                                  >
                                    {p}
                                  </p>
                                ))}
                            </div>
                          )}

                          {msg.contexts && msg.contexts.length > 0 && (
                            <div className="mt-6 space-y-4">
                              <h3 className="text-sm font-semibold text-gray-700">
                                Related Verses
                              </h3>

                              <div className="space-y-3">
                                {msg.contexts.map((v, idx) => {
                                  const teluguText =
                                    teluguTranslations[v.id] || v.telugu;
                                  const isLoadingTelugu =
                                    loadingTeluguFor === v.id;
                                  const currentLanguage =
                                    verseLanguages[v.id] || "english";

                                  return (
                                    <div
                                      key={idx}
                                      className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm hover:shadow-md transition"
                                    >
                                      <div className="flex items-center justify-between mb-4">
                                        <div className="flex gap-2 text-xs">
                                          <span className="px-3 py-1 bg-peacock-100 text-peacock-700 rounded-full font-medium">
                                            {v.chapter}
                                          </span>
                                          <span className="px-3 py-1 bg-peacock-100 text-peacock-700 rounded-full font-medium">
                                            {v.verse}
                                          </span>
                                        </div>
                                        <button
                                          onClick={() => togglePlayVerse(v)}
                                          className={`p-2 rounded-lg transition ${
                                            playingVerseId === v.id
                                              ? "bg-peacock-600 text-white"
                                              : "text-peacock-600 hover:bg-peacock-50"
                                          }`}
                                        >
                                          {playingVerseId === v.id ? (
                                            <Pause className="h-5 w-5" />
                                          ) : (
                                            <Play className="h-5 w-5" />
                                          )}
                                        </button>
                                      </div>

                                      <blockquote className="mb-4 p-4 bg-peacock-50 rounded-lg border-l-4 border-peacock-500">
                                        <p className="text-gray-800 font-medium text-base leading-relaxed">
                                          {v.sanskrit}
                                        </p>
                                      </blockquote>

                                      {/* Language Toggle for this verse */}
                                      <div className="flex flex-wrap gap-2 mb-4">
                                        <button
                                          onClick={() =>
                                            handleVerseLanguageChange(
                                              v.id,
                                              "english"
                                            )
                                          }
                                          className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                                            currentLanguage === "english"
                                              ? "bg-peacock-600 text-white shadow-sm"
                                              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                          }`}
                                        >
                                          English
                                        </button>
                                        <button
                                          onClick={() =>
                                            handleVerseLanguageChange(
                                              v.id,
                                              "hindi"
                                            )
                                          }
                                          className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                                            currentLanguage === "hindi"
                                              ? "bg-peacock-600 text-white shadow-sm"
                                              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                          }`}
                                        >
                                          Hindi
                                        </button>
                                        <button
                                          onClick={() =>
                                            handleVerseLanguageChange(
                                              v.id,
                                              "telugu"
                                            )
                                          }
                                          className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                                            currentLanguage === "telugu"
                                              ? "bg-peacock-600 text-white shadow-sm"
                                              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                          }`}
                                        >
                                          Telugu
                                        </button>
                                      </div>

                                      {/* Translation Display */}
                                      <div className="bg-gray-50 rounded-lg p-4">
                                        {currentLanguage === "english" && (
                                          <p className="text-sm text-gray-700 leading-relaxed">
                                            {v.english}
                                          </p>
                                        )}

                                        {currentLanguage === "hindi" && (
                                          <p className="text-sm text-gray-700 leading-relaxed">
                                            {v.hindi}
                                          </p>
                                        )}

                                        {currentLanguage === "telugu" && (
                                          <div className="text-sm text-gray-700">
                                            {isLoadingTelugu ? (
                                              <div className="flex items-center gap-2 text-peacock-600">
                                                <Loader2 className="h-5 w-5 animate-spin" />
                                                <span>
                                                  Translating to Telugu...
                                                </span>
                                              </div>
                                            ) : teluguText ? (
                                              <p className="leading-relaxed">
                                                {teluguText}
                                              </p>
                                            ) : (
                                              <button
                                                onClick={() =>
                                                  fetchTeluguTranslation(v)
                                                }
                                                className="text-peacock-600 hover:underline font-medium"
                                              >
                                                Click to translate to Telugu
                                              </button>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {msg.role === "user" && (
                      <div className="flex-shrink-0 w-8 h-8 mt-1 bg-gray-700 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                        {user?.username?.[0]?.toUpperCase() || "U"}
                      </div>
                    )}
                  </motion.div>
                ))}

                {loading && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex gap-4"
                  >
                    <div className="flex-shrink-0 w-8 h-8 bg-peacock-600 rounded-full flex items-center justify-center text-white font-semibold">
                      G
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span>Thinking...</span>
                    </div>
                  </motion.div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </div>

        {/* Input Area */}
        <div className="border-t border-gray-200 bg-white p-4">
          <form onSubmit={handleAsk} className="max-w-3xl mx-auto">
            <div className="relative flex items-end gap-2 bg-white border border-gray-300 rounded-2xl shadow-sm focus-within:border-peacock-500 focus-within:ring-2 focus-within:ring-peacock-200 transition">
              <textarea
                ref={textareaRef}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleAsk(e);
                  }
                }}
                placeholder="Ask about Bhagavad Gita wisdom..."
                className="flex-1 px-4 py-3 bg-transparent border-none outline-none resize-none max-h-[200px] text-gray-800 placeholder-gray-400"
                rows={1}
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !question.trim()}
                className="m-2 p-2 bg-peacock-600 hover:bg-peacock-700 disabled:bg-gray-300 text-white rounded-lg transition"
              >
                <Send className="h-5 w-5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
