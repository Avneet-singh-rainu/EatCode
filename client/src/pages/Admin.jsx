import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import api from "../utils/authApi";
import { API_BASE } from "../utils/apiBase";
import { invalidateTopicCache } from "../utils/api";
import { toast } from "../utils/toast";
import { AdminLibrarySkeleton } from "../components/LoadingSkeletons";

function getStoredUser() {
  try {
    const raw = sessionStorage.getItem("user");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed[0] : parsed;
  } catch { return null; }
}

const moveItem = (items, fromKey, toKey, getKey) => {
  const from = items.findIndex((item) => getKey(item) === fromKey);
  const to = items.findIndex((item) => getKey(item) === toKey);
  if (from < 0 || to < 0 || from === to) return items;
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
};

const Admin = () => {
  const reduxUser = useSelector((state) => state.userSlice.data);
  const me = reduxUser || getStoredUser();
  const isAdmin = me?.role === "admin";
  const [tree, setTree] = useState([]);
  const [stats, setStats] = useState({ total: 0, articles: 0, problems: 0, tracks: 0 });
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("All");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dragged, setDragged] = useState(null);
  const treeContainerRef = useRef(null);

  const setAllTreeNodes = (open) => {
    treeContainerRef.current?.querySelectorAll("details").forEach((node) => {
      node.open = open;
    });
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get(`${API_BASE}/api/topics/admin/tree`);
      setTree(Array.isArray(data.tree) ? data.tree : []);
      setStats(data.stats || { total: 0, articles: 0, problems: 0, tracks: 0 });
    } catch (err) {
      setError(err?.response?.data?.message || "Could not load the curriculum.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { if (isAdmin) load(); }, [isAdmin, load]);

  const saveOrder = async (level, nextTree, trackName, topicName) => {
    let items;
    if (level === "track") {
      items = nextTree.map((item) => ({ track: item.track }));
    } else if (level === "topic") {
      const parent = nextTree.find((item) => item.track === trackName);
      items = (parent?.topics || []).map((item) => ({ name: item.name }));
    } else {
      const parent = nextTree.find((item) => item.track === trackName);
      const group = parent?.topics.find((item) => item.name === topicName);
      items = (group?.items || []).map((item) => ({ id: item.id }));
    }
    try {
      setSaving(true);
      await api.put(`${API_BASE}/api/topics/admin/reorder`, {
        level, track: trackName, topic: topicName, items,
      });
      toast("Learning order saved.", { tone: "success" });
    } catch (err) {
      toast(err?.response?.data?.message || "Could not save the new order.", { tone: "error" });
      await load();
    } finally { setSaving(false); }
  };

  const handleDrop = async (event, target) => {
    event.preventDefault();
    event.stopPropagation();
    const source = dragged;
    setDragged(null);
    if (!source || source.level !== target.level) return;
    if (source.level !== "track" && source.track !== target.track) return;
    if (source.level === "content" && source.topic !== target.topic) return;
    if (source.key === target.key) return;

    let nextTree = tree;
    if (source.level === "track") {
      nextTree = moveItem(tree, source.key, target.key, (item) => item.track);
    } else {
      nextTree = tree.map((trackNode) => {
        if (trackNode.track !== source.track) return trackNode;
        if (source.level === "topic") {
          return {
            ...trackNode,
            topics: moveItem(trackNode.topics, source.key, target.key, (item) => item.name),
          };
        }
        return {
          ...trackNode,
          topics: trackNode.topics.map((topicNode) => topicNode.name !== source.topic
            ? topicNode
            : { ...topicNode, items: moveItem(topicNode.items, source.key, target.key, (item) => item.id) }),
        };
      });
    }
    setTree(nextTree);
    await saveOrder(source.level, nextTree, source.track, source.topic);
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete "${item.title || "Untitled content"}"? This cannot be undone.`)) return;
    try {
      await api.delete(`${API_BASE}/api/topics/id/${item.id}`);
      invalidateTopicCache(item.id);
      toast("Content deleted.", { tone: "success" });
      await load();
    } catch (err) {
      toast(err?.response?.data?.message || "Delete failed.", { tone: "error" });
    }
  };

  const visibleTree = useMemo(() => {
    const term = query.trim().toLowerCase();
    return tree.map((trackNode) => {
      const trackMatch = !term || trackNode.track.toLowerCase().includes(term);
      const topics = trackNode.topics.map((topicNode) => {
        const topicMatch = !term || topicNode.name.toLowerCase().includes(term);
        const items = topicNode.items.filter((item) => {
          const kindMatch = kind === "All" || item.kind === kind;
          const textMatch = !term || trackMatch || topicMatch ||
            (item.title || "").toLowerCase().includes(term) ||
            (item.difficulty || "").toLowerCase().includes(term);
          return kindMatch && textMatch;
        });
        return { ...topicNode, items };
      }).filter((topicNode) => topicNode.items.length > 0 || (!term && kind === "All"));
      return { ...trackNode, topics };
    }).filter((trackNode) => trackNode.topics.length > 0 || (!term && kind === "All"));
  }, [tree, query, kind]);

  if (!me) return <div className="ec-admin-gate"><Link to="/login">Log in to continue →</Link></div>;
  if (!isAdmin) return <div className="ec-admin-gate"><div><h1>Admin access required</h1><p>Your account does not have permission to manage content.</p></div></div>;

  return (
    <main className="ec-admin-page">
      <header className="ec-admin-hero">
        <div><span className="ec-admin-eyebrow">EATCODE · CONTROL ROOM</span><h1>Curriculum manager<span>.</span></h1><p>Organise learning paths in the order people should study them.</p></div>
        <div className="ec-admin-hero-actions"><Link to="/admin/stats" className="ec-admin-secondary">Analytics ↗</Link><Link to="/admin/new" className="ec-admin-primary">＋ New content</Link></div>
      </header>

      <section className="ec-admin-stats" aria-label="Library overview">
        {[
          { label: "All content", value: stats.total, hint: "Published records" },
          { label: "Articles", value: stats.articles, hint: "Guides and explanations" },
          { label: "Problems", value: stats.problems, hint: `${stats.tracks} learning tracks` },
        ].map((stat) => <article className="ec-admin-stat" key={stat.label}><span>{stat.label}</span><strong>{Number(stat.value || 0).toLocaleString()}</strong><small>{stat.hint}</small></article>)}
      </section>

      <section className="ec-admin-library ec-admin-tree-library">
        <div className="ec-admin-library-heading">
          <div><span className="ec-admin-eyebrow">LEARNING STRUCTURE</span><h2>Manage content</h2><p className="ec-admin-tree-hint">Drag tracks, topics or individual resources to change their learning order.</p></div>
          <span className="ec-admin-count">{stats.tracks} tracks · {stats.total} items</span>
        </div>
        <div className="ec-admin-toolbar">
          <label className="ec-admin-search"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search track, topic or content..." /></label>
          <select value={kind} onChange={(event) => setKind(event.target.value)} aria-label="Filter by content type"><option value="All">All types</option><option value="article">Articles</option><option value="problem">Problems</option></select>
          <div className="ec-admin-tree-controls">
            <button type="button" onClick={() => setAllTreeNodes(true)} disabled={loading || visibleTree.length === 0}>Expand all</button>
            <button type="button" onClick={() => setAllTreeNodes(false)} disabled={loading || visibleTree.length === 0}>Collapse all</button>
            <button type="button" onClick={load} disabled={loading || saving}>↻ Refresh</button>
          </div>
        </div>
        {error && <div className="ec-admin-error" role="alert">{error}</div>}
        {saving && <div className="ec-admin-tree-saving" role="status">Saving learning order…</div>}
        {loading ? <AdminLibrarySkeleton /> : visibleTree.length === 0 ? (
          <div className="ec-admin-empty"><span>⌕</span><h3>No content found</h3><p>Try changing your search or create something new.</p><Link to="/admin/new">Create content →</Link></div>
        ) : (
          <div className="ec-admin-tree" ref={treeContainerRef}>
            {visibleTree.map((trackNode) => (
              <details key={trackNode.track} className="ec-admin-tree-track"
                onDragOver={(event) => { if (dragged?.level === "track") event.preventDefault(); }}
                onDrop={(event) => handleDrop(event, { level: "track", key: trackNode.track })}>
                <summary draggable onDragStart={() => setDragged({ level: "track", key: trackNode.track })}
                  onDragEnd={() => setDragged(null)} className="ec-admin-tree-track-summary">
                  <span className="ec-admin-tree-grip" title="Drag to reorder" aria-hidden="true">⠿</span>
                  <span className="ec-admin-tree-chevron" aria-hidden="true">▸</span>
                  <span className="ec-admin-tree-node-icon">▤</span>
                  <span className="ec-admin-tree-node-name">{trackNode.track}</span>
                  <span className="ec-admin-tree-node-count">{trackNode.topics.length} topics</span>
                  <Link to={`/admin/new?track=${encodeURIComponent(trackNode.track)}`} onClick={(event) => event.stopPropagation()} className="ec-admin-tree-add">＋ Add</Link>
                </summary>
                <div className="ec-admin-tree-children">
                  {trackNode.topics.map((topicNode) => (
                    <details key={topicNode.name} className="ec-admin-tree-topic"
                      onDragOver={(event) => { if (dragged?.level === "topic" && dragged.track === trackNode.track) event.preventDefault(); }}
                      onDrop={(event) => handleDrop(event, { level: "topic", track: trackNode.track, key: topicNode.name })}>
                      <summary draggable onDragStart={() => setDragged({ level: "topic", track: trackNode.track, key: topicNode.name })}
                        onDragEnd={() => setDragged(null)} className="ec-admin-tree-topic-summary">
                        <span className="ec-admin-tree-grip" title="Drag to reorder" aria-hidden="true">⠿</span>
                        <span className="ec-admin-tree-chevron" aria-hidden="true">▸</span>
                        <span className="ec-admin-tree-node-icon">▱</span>
                        <span className="ec-admin-tree-node-name">{topicNode.name}</span>
                        <span className="ec-admin-tree-node-count">{topicNode.items.length} items</span>
                        <Link to={`/admin/new?track=${encodeURIComponent(trackNode.track)}&topic=${encodeURIComponent(topicNode.name)}`} onClick={(event) => event.stopPropagation()} className="ec-admin-tree-add">＋ Add</Link>
                      </summary>
                      <div className="ec-admin-tree-content">
                        {topicNode.items.map((item) => {
                          const article = item.kind === "article";
                          return (
                            <div key={item.id} className="ec-admin-tree-item"
                              draggable
                              onDragStart={() => setDragged({ level: "content", track: trackNode.track, topic: topicNode.name, key: item.id })}
                              onDragEnd={() => setDragged(null)}
                              onDragOver={(event) => { if (dragged?.level === "content" && dragged.track === trackNode.track && dragged.topic === topicNode.name) event.preventDefault(); }}
                              onDrop={(event) => handleDrop(event, { level: "content", track: trackNode.track, topic: topicNode.name, key: item.id })}>
                              <span className="ec-admin-tree-grip" title="Drag to reorder" aria-hidden="true">⠿</span>
                              <span className="ec-admin-tree-content-icon" data-kind={article ? "article" : "problem"}>{article ? "Aa" : "{ }"}</span>
                              <span className="ec-admin-tree-item-main"><strong>{item.title || "Untitled content"}</strong><small>{article ? "Article" : "Problem"}{item.difficulty ? ` · ${item.difficulty}` : ""}</small></span>
                              <span className="ec-admin-tree-item-actions"><Link to={`/admin/edit/${item.id}`} draggable="false">Edit</Link><button type="button" onClick={() => remove(item)}>Delete</button></span>
                            </div>
                          );
                        })}
                        {topicNode.items.length === 0 && <p className="ec-admin-tree-empty">No matching content in this topic.</p>}
                      </div>
                    </details>
                  ))}
                </div>
              </details>
            ))}
          </div>
        )}
      </section>
      <div className="ec-admin-bottom-link"><Link to="/topics">← Back to learning library</Link></div>
    </main>
  );
};

export default Admin;
