import axiosInstance from './axios';

export const authAPI = {
  register: async (userData) => {
    const response = await axiosInstance.post('/api/auth/register', userData);
    return response.data;
  },

  login: async (credentials) => {
    const response = await axiosInstance.post('/api/auth/login', credentials);
    return response.data;
  },

  getCurrentUser: async () => {
    const response = await axiosInstance.get('/api/auth/me');
    return response.data;
  },
};

export const gitaAPI = {
  ask: async (question, top_k = 5, threshold = 0.2) => {
    const response = await axiosInstance.post('/api/ask', {
      question,
      top_k,
      threshold,
    });
    return response.data;
  },

  getChatHistory: async (skip = 0, limit = 20) => {
    const response = await axiosInstance.get('/api/chat-history', {
      params: { skip, limit },
    });
    return response.data;
  },

  getChatById: async (chatId) => {
    const response = await axiosInstance.get(`/api/chat-history/${chatId}`);
    return response.data;
  },

  deleteChat: async (chatId) => {
    const response = await axiosInstance.delete(`/api/chat-history/${chatId}`);
    return response.data;
  },

  translateToTelugu: async (verseId, english, hindi) => {
    const response = await axiosInstance.post('/api/translate/telugu', {
      verse_id: verseId,
      english,
      hindi,
    });
    return response.data;
  },
};
