import axios from "axios";
import { API_BASE } from "./apiBase";

const SUMMARY_CACHE_TTL = 60 * 1000;
const DETAIL_CACHE_TTL = 5 * 60 * 1000;
let topicSummaryCache = null;
let topicSummaryExpiresAt = 0;
let topicSummaryRequest = null;
const topicDetailCache = new Map();
const topicDetailRequests = new Map();

export const fetchTopicSummaries = async ({ force = false } = {}) => {
  if (!force && topicSummaryCache && Date.now() < topicSummaryExpiresAt) return topicSummaryCache;
  if (!force && topicSummaryRequest) return topicSummaryRequest;
  topicSummaryRequest = axios
    .get(`${API_BASE}/api/topics`, { params: { summary: true } })
    .then(({ data }) => {
      topicSummaryCache = Array.isArray(data) ? data : [];
      topicSummaryExpiresAt = Date.now() + SUMMARY_CACHE_TTL;
      return topicSummaryCache;
    })
    .catch((error) => {
      console.error("Failed to fetch topic summaries:", error);
      return [];
    })
    .finally(() => { topicSummaryRequest = null; });
  return topicSummaryRequest;
};

export const fetchTopicById = async (id, { force = false } = {}) => {
  if (!id) throw new Error("A topic ID is required");
  const key = String(id);
  const cached = topicDetailCache.get(key);
  if (!force && cached && Date.now() < cached.expiresAt) return cached.data;
  if (!force && topicDetailRequests.has(key)) return topicDetailRequests.get(key);
  const request = axios
    .get(`${API_BASE}/api/topics/id/${encodeURIComponent(key)}`)
    .then(({ data }) => {
      const detail = { ...data, _detailLoaded: true };
      topicDetailCache.set(key, { data: detail, expiresAt: Date.now() + DETAIL_CACHE_TTL });
      return detail;
    })
    .finally(() => topicDetailRequests.delete(key));
  topicDetailRequests.set(key, request);
  return request;
};

export const invalidateTopicCache = (id) => {
  if (id) topicDetailCache.delete(String(id));
  else topicDetailCache.clear();
  topicSummaryCache = null;
  topicSummaryExpiresAt = 0;
  topicSummaryRequest = null;
};

export const fetchAllTopics = async () => {
  try {
    const resp = await axios.get(`${API_BASE}/api/topics`);
    return resp.data;
  } catch (error) {
    console.log(error);
    return error;
  }
};

export const fetchTracks = async () => {
  try {
    const resp = await axios.get(`${API_BASE}/api/topics/tracks`);
    return resp.data;
  } catch (error) {
    console.log(error);
    return [];
  }
};
export const API_THIS_MONTH_QUESTIONS = async (userId) => {
  try {
    const resp = await axios.get(
      `${API_BASE}/user/${userId}/topics-solved-this-month`
    );
    return resp.data;
  } catch (error) {
    console.log(error);
    return error;
  }
};
