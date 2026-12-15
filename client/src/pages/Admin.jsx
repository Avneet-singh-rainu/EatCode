import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import api from "../utils/authApi";
import { API_BASE } from "../utils/apiBase";
import { invalidateTopicCache } from "../utils/api";
import { toast } from "../utils/toast";

function getStoredUser() {
  try { const raw = sessionStorage.getItem("user"); if (!raw) return null; const parsed = JSON.parse(raw); return Array.isArray(parsed) ? parsed[0] : parsed; } catch { return null; }
}
const PAGE_SIZE = 15;

const Admin = () => {
  const reduxUser = useSelector((state) => state.userSlice.data);
  const me = reduxUser || getStoredUser();
  const isAdmin = me?.role === "admin";
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({ total: 0, articles: 0, problems: 0, tracks: 0 });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (nextPage, search, nextKind) => {
    setLoading(true); setError("");
    try {
      const { data } = await api.get(`${API_BASE}/api/topics/admin/list`, {
        params: { page: nextPage, pageSize: PAGE_SIZE, search, kind: nextKind === "All" ? "" : nextKind },
      });
      setItems(Array.isArray(data.items) ? data.items : []);
      setStats(data.stats || { total: data.total || 0, articles: 0, problems: 0, tracks: 0 });
      setTotal(data.total || 0); setPage(data.page || nextPage); setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err?.response?.data?.message || "Could not load the content library.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    const timer = window.setTimeout(() => load(1, query, kind), 280);
    return () => window.clearTimeout(timer);
  }, [isAdmin, query, kind, load]);

  const changePage = (next) => {
    if (next < 1 || next > totalPages || loading) return;
    load(next, query, kind);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (item) => {
    const id = item._id || item.id;
    if (!window.confirm(`Delete "${item.title || "Untitled content"}"? This cannot be undone.`)) return;
    try {
      await api.delete(`${API_BASE}/api/topics/id/${id}`);
      invalidateTopicCache(id); toast("Content deleted.", { tone: "success" });
      load(page, query, kind);
    } catch (err) { toast(err?.response?.data?.message || "Delete failed.", { tone: "error" }); }
  };

  if (!me) return <div className="ec-admin-gate"><Link to="/login">Log in to continue →</Link></div>;
  if (!isAdmin) return <div className="ec-admin-gate"><div><h1>Admin access required</h1><p>Your account does not have permission to manage content.</p></div></div>;

  const first = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const last = Math.min(page * PAGE_SIZE, total);

  return (
    <main className="ec-admin-page">
      <header className="ec-admin-hero">
        <div><span className="ec-admin-eyebrow">EATCODE · CONTROL ROOM</span><h1>Content library<span>.</span></h1><p>Manage learning tracks, articles and coding challenges from one place.</p></div>
        <div className="ec-admin-hero-actions"><Link to="/admin/stats" className="ec-admin-secondary">Analytics ↗</Link><Link to="/admin/new" className="ec-admin-primary">＋ New content</Link></div>
      </header>
      <section className="ec-admin-stats" aria-label="Library overview">
        {[
          { label: "All content", value: stats.total, hint: "Published records" },
          { label: "Articles", value: stats.articles, hint: "Guides and explanations" },
          { label: "Problems", value: stats.problems, hint: `${stats.tracks} learning tracks` },
        ].map((stat) => <article className="ec-admin-stat" key={stat.label}><span>{stat.label}</span><strong>{stat.value.toLocaleString()}</strong><small>{stat.hint}</small></article>)}
      </section>
      <section className="ec-admin-library">
        <div className="ec-admin-library-heading"><div><span className="ec-admin-eyebrow">YOUR LIBRARY</span><h2>Manage content</h2></div><span className="ec-admin-count">{total.toLocaleString()} records</span></div>
        <div className="ec-admin-toolbar">
          <label className="ec-admin-search"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title, topic or track..." /></label>
          <select value={kind} onChange={(event) => setKind(event.target.value)} aria-label="Filter by content type"><option value="All">All types</option><option value="article">Articles</option><option value="problem">Problems</option></select>
          <button type="button" onClick={() => load(page, query, kind)} disabled={loading}>↻ Refresh</button>
        </div>
        {error && <div className="ec-admin-error" role="alert">{error}</div>}
        {loading ? <div className="ec-admin-loading"><span /><span /><span /></div> : items.length === 0 ? (
          <div className="ec-admin-empty"><span>✳</span><h3>No content found</h3><p>Try changing your search or create something new.</p><Link to="/admin/new">Create content →</Link></div>
        ) : (
          <div className="ec-admin-list">{items.map((item) => {
            const id = item._id || item.id; const article = item.kind === "article";
            return <article className="ec-admin-row" key={id}>
              <div className="ec-admin-kind-icon" data-kind={article ? "article" : "problem"}>{article ? "Aa" : "{ }"}</div>
              <div className="ec-admin-row-main"><div className="ec-admin-row-title"><h3>{item.title || "Untitled content"}</h3><span data-kind={article ? "article" : "problem"}>{article ? "Article" : "Problem"}</span></div><p>{item.track || "DSA"} <i>/</i> {item.name || "Misc"}{!article && item.difficulty ? <><i>/</i>{item.difficulty}</> : null}</p></div>
              <div className="ec-admin-row-actions"><Link to={`/admin/edit/${id}`}>Edit</Link><button type="button" onClick={() => remove(item)}>Delete</button></div>
            </article>;
          })}</div>
        )}
        <footer className="ec-admin-pagination"><span>Showing <b>{first}–{last}</b> of <b>{total}</b></span><div><button type="button" onClick={() => changePage(page - 1)} disabled={page <= 1 || loading}>← Previous</button><span>Page <b>{page}</b> of <b>{totalPages}</b></span><button type="button" onClick={() => changePage(page + 1)} disabled={page >= totalPages || loading}>Next →</button></div></footer>
      </section>
      <div className="ec-admin-bottom-link"><Link to="/topics">← Back to learning library</Link></div>
    </main>
  );
};
export default Admin;
