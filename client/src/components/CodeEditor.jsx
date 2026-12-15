import React, { useState, useEffect, useRef, useMemo } from "react";
import Editor from "@monaco-editor/react";
import ReactPlayer from "react-player";
import { useDispatch, useSelector } from "react-redux";
import { executeCode } from "../store/codeExecutionSlice";
import { Link, useLocation, useParams } from "react-router-dom";
import { fetchTopicById } from "../utils/api";
import { API_BASE } from "../utils/apiBase";
import { useTheme } from "../hooks/useTheme";
import { useNavigate } from "react-router-dom";
import api from "../utils/authApi";
import fetchUserByid from "../utils/fetchUserById";
import ArticleView from "./ArticleView";
import MarkdownContent from "./MarkdownContent";
import usePageSeo from "../hooks/usePageSeo";

function getStoredUser() {
  try {
    const raw = sessionStorage.getItem("user");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed[0] : parsed;
  } catch {
    return null;
  }
}

function difficultyColor(d) {
  if (d === "Easy") return "text-emerald-600 dark:text-emerald-400";
  if (d === "Medium") return "text-amber-600 dark:text-amber-400";
  return "text-rose-600 dark:text-rose-400";
}

// Wandbox compiles Java as prog.java, so no `public class` (it fails to compile).
const STARTERS = {
  java: `import java.util.*;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        // Write your code here
        System.out.println("Hello EatCode");
    }
}`,
  python: `import sys

def solve():
    data = sys.stdin.read().strip()
    # Write your code here
    print("Hello EatCode")

if __name__ == "__main__":
    solve()`,
  javascript: `const fs = require('fs');
const input = fs.readFileSync(0, 'utf8').trim();
// Write your code here
console.log("Hello EatCode");`,
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    // Write your code here
    cout << "Hello EatCode";
    return 0;
}`,
};

const LANG_OPTIONS = [
  { id: "java", label: "Java", monaco: "java" },
  { id: "python", label: "Python", monaco: "python" },
  { id: "javascript", label: "JavaScript", monaco: "javascript" },
  { id: "cpp", label: "C++", monaco: "cpp" },
];

function toCode(c, lang) {
  if (Array.isArray(c)) c = c.join("\n");
  const s = c == null ? "" : String(c);
  if (s.trim()) return s;
  return STARTERS[lang] || STARTERS.java;
}

function CodeEditor() {
  const location = useLocation();
  const params = useParams();
  const { isDark } = useTheme();
  const [data, setData] = useState(location.state?.data || null);
  const [loadingProblem, setLoadingProblem] = useState(!location.state?.data?._detailLoaded);
  const { isLoading, isError, errorMessage } = useSelector(
    (state) => state.codeExecution
  );
  const [lang, setLang] = useState("java");
  // Keep edits per language so switching doesn't lose work
  const [codes, setCodes] = useState(() => ({
    java: toCode(location.state?.data?.code, "java"),
  }));
  const code = codes[lang] ?? STARTERS[lang];
  const setCode = (v) => setCodes((prev) => ({ ...prev, [lang]: v || "" }));
  const [output, setOutput] = useState("");
  const [inp, setInp] = useState("");
  const [showVideo, setShowVideo] = useState(true);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const outputRef = useRef(null);
  const wasRunning = useRef(false);

  // Bring the output into view when a run finishes (mobile / small screens)
  useEffect(() => {
    if (wasRunning.current && !isLoading) {
      outputRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    wasRunning.current = isLoading;
  }, [isLoading]);


  // Progress tracking (replaces the old per-topic list page)
  const [isSaved, setIsSaved] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const pid = data?._id || data?.id;
  const seoDescription = String(
    data?.description ||
      data?.statement ||
      data?.content ||
      `Practise ${data?.title || "coding problems"} with explanations and code examples on EatCode.`
  )
    .replace(/[#>*_`\[\]()]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
  const isArticle = (data?.kind || "problem") === "article";
  usePageSeo({
    title: data?.title
      ? `${data.title} ${isArticle ? "Guide" : "Coding Problem"}`
      : "Coding Problems and Practice",
    description: seoDescription,
    type: isArticle ? "article" : "website",
    indexable: Boolean(data) && !loadingProblem,
    structuredData: data
      ? {
          "@context": "https://schema.org",
          "@type": isArticle ? "Article" : "LearningResource",
          headline: data.title,
          name: data.title,
          description: seoDescription,
          learningResourceType: isArticle ? "Programming guide" : "Coding problem",
          ...(data.difficulty ? { educationalLevel: data.difficulty } : {}),
        }
      : null,
  });
  const storedUid = getStoredUser();
  const myId = storedUid?._id || storedUid?.id;

  useEffect(() => {
    if (!myId || !pid) return;
    fetchUserByid(myId)
      .then((u) => {
        if (!u) return;
        setIsSaved((u.bookmarks || []).includes(pid));
        setIsDone((u.completed || []).some((c) => c.questionId === pid));
      })
      .catch(() => {});
  }, [myId, pid]);

  const toggleSave = async () => {
    if (!myId) return navigate("/login");
    const next = !isSaved;
    setIsSaved(next);
    try {
      await api.post(`${API_BASE}/user/${myId}/${pid}`);
    } catch (e) {
      setIsSaved(!next);
      if (e.response?.status === 401) navigate("/login");
    }
  };

  const toggleDone = async () => {
    if (!myId) return navigate("/login");
    const next = !isDone;
    setIsDone(next);
    try {
      await api.put(`${API_BASE}/user/${myId}/complete/${pid}`);
    } catch (e) {
      setIsDone(!next);
      if (e.response?.status === 401) navigate("/login");
    }
  };

  useEffect(() => {
    const qid = params.question || data?._id || data?.id;
    if (data?._detailLoaded) {
      setLoadingProblem(false);
      return undefined;
    }
    if (!qid) {
      setLoadingProblem(false);
      return undefined;
    }
    let active = true;
    setLoadingProblem(true);
    fetchTopicById(qid)
      .then((detail) => {
        if (!active) return;
        setData(detail);
        setCodes({ java: toCode(detail?.code, "java") });
      })
      .catch((error) => {
        if (active) console.error("Failed to load problem:", error);
      })
      .finally(() => { if (active) setLoadingProblem(false); });
    return () => { active = false; };
  }, [params.question, data?._id, data?.id, data?._detailLoaded]);

  const runCode = async () => {
    try {
      const resultAction = await dispatch(
        executeCode({ code, input: inp, language: lang })
      );
      if (resultAction.meta.requestStatus === "fulfilled") {
        setOutput(resultAction.payload.output || "No output");
      } else {
        const msg = resultAction.payload;
        setOutput(
          `Error: ${typeof msg === "string" ? msg : JSON.stringify(msg)}`
        );
      }
    } catch (error) {
      console.error("Execution error:", error);
      setOutput("Error: Something went wrong.");
    }
  };

  const listPath = useMemo(() => {
    const from = location.state?.from || "";
    const t = params.track || data?.track;
    if (t) return `/topics/${t.toLowerCase()}${from}`;
    // legacy /topics/:topicname/:question URLs
    return "/topics";
  }, [params.track, data?.track, location.state?.from]);

  // Articles (e.g. LangChain track) render as reading pages, not editors
  if (!loadingProblem && data && (data.kind || "problem") === "article") {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-200">
        <div className="w-full px-4 py-4">
          <Link
            to={listPath}
            className="text-emerald-700 dark:text-emerald-400 hover:underline text-sm"
          >
            ← Back to list
          </Link>
          <div className="mt-3">
            <ArticleView data={data} />
          </div>
        </div>
      </div>
    );
  }

  if (loadingProblem) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-200 flex items-center justify-center">
        Loading problem...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-200 flex flex-col items-center justify-center gap-4">
        <p>Problem not found.</p>
        <Link
          to="/topics"
          className="text-emerald-700 dark:text-emerald-400 hover:underline"
        >
          ← Back to topics
        </Link>
      </div>
    );
  }

  return (
    <main className="ec-workspace ec-workspace-redesign min-h-[calc(100vh-3.5rem)]">
      <header className="ec-workspace-header">
        <div className="ec-workspace-breadcrumbs">
          <Link to="/">Home</Link><span>/</span><Link to={listPath}>Problems</Link><span>/</span><span>{data.title}</span>
        </div>
        <div className="ec-workspace-title-row">
          <div className="ec-workspace-title">
            <span className="ec-workspace-kicker">{data.track || "PRACTICE SESSION"}</span>
            <h1>{data.title}</h1>
            <div className="ec-workspace-meta">
              {data.difficulty && <span className={`ec-workspace-difficulty ${difficultyColor(data.difficulty)}`}>{data.difficulty}</span>}
              {(data.tags || []).slice(0, 4).map((tag) => <span className="ec-workspace-tag" key={tag}>{tag}</span>)}
            </div>
          </div>
          <div className="ec-workspace-actions">
            <button type="button" onClick={toggleSave} className={isSaved ? "is-saved" : ""} aria-label={isSaved ? "Remove bookmark" : "Bookmark problem"}>{isSaved ? "★ Saved" : "☆ Save"}</button>
            <button type="button" onClick={toggleDone} className={isDone ? "is-done" : ""}>{isDone ? "✓ Completed" : "Mark complete"}</button>
          </div>
        </div>
      </header>

      <div className="ec-workspace-layout">
        <section className="ec-workspace-problem" aria-label="Problem description">
          <div className="ec-workspace-panel-heading"><span>THE CHALLENGE</span><span>READ & UNDERSTAND</span></div>
          {data.desc && <p className="ec-workspace-description">{data.desc}</p>}
          {data.content && (
            <div className="ec-workspace-statement">
              <h2>Problem statement</h2>
              <MarkdownContent content={data.content} images={data.exampleImages || []} className="text-[17px]" storageKey={data._id || data.id || data.title} />
            </div>
          )}
          {(data.examples || []).length > 0 && (
            <section className="ec-workspace-examples">
              <h2>Worked examples</h2>
              {data.examples.map((example, index) => (
                <article className="ec-workspace-example" key={index}>
                  <div className="ec-workspace-example-title"><span>EXAMPLE {String(index + 1).padStart(2, "0")}</span></div>
                  <div className="ec-workspace-example-grid">
                    <div><span>INPUT</span><pre>{example.input}</pre></div>
                    <div><span>OUTPUT</span><pre>{example.output}</pre></div>
                  </div>
                  {example.explanation && <p>{example.explanation}</p>}
                </article>
              ))}
            </section>
          )}
          <div className="ec-workspace-resources">
            {data.link && <a href={data.link} target="_blank" rel="noopener noreferrer">Original problem ↗</a>}
            {data.videoUrl && <button type="button" onClick={() => setShowVideo((value) => !value)}>{showVideo ? "Hide walkthrough" : "Watch walkthrough"}</button>}
          </div>
          {showVideo && data.videoUrl && <div className="ec-workspace-video"><ReactPlayer url={data.videoUrl} controls width="100%" height="100%" /></div>}
        </section>

        <section className="ec-workspace-coding" aria-label="Code workspace">
          <div className="ec-workspace-editor-panel">
            <div className="ec-workspace-editor-toolbar">
              <div><span className="ec-workspace-live-dot" /><strong>WORKSPACE</strong><span className="ec-workspace-file">solution.{lang === "javascript" ? "js" : lang === "python" ? "py" : lang === "cpp" ? "cpp" : "java"}</span></div>
              <div className="ec-workspace-editor-controls">
                <label htmlFor="workspace-language">Language</label>
                <select id="workspace-language" value={lang} onChange={(event) => setLang(event.target.value)}>
                  {LANG_OPTIONS.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                </select>
                <button type="button" onClick={runCode} disabled={isLoading}>{isLoading ? "Running…" : "▶ Run code"}</button>
              </div>
            </div>
            <div className="ec-workspace-monaco">
              <Editor height="100%" defaultLanguage="java" language={LANG_OPTIONS.find((option) => option.id === lang)?.monaco || "java"} theme={isDark ? "vs-dark" : "vs"} value={code} onChange={(value) => setCode(value || "")} options={{ fontSize: 14, minimap: { enabled: false }, scrollBeyondLastLine: false, automaticLayout: true, padding: { top: 18, bottom: 18 } }} />
            </div>
            <div className="ec-workspace-editor-footer"><span>Use custom input to test your solution.</span><span>{lang.toUpperCase()}</span></div>
          </div>

          <div className="ec-workspace-console-grid">
            <section className="ec-workspace-input-panel">
              <div className="ec-workspace-console-heading"><h2>Custom input</h2><span>STDIN</span></div>
              <textarea value={inp} onChange={(event) => setInp(event.target.value)} rows={4} placeholder="Enter input for your program…" />
            </section>
            <section ref={outputRef} className="ec-workspace-output-panel">
              <div className="ec-workspace-console-heading"><h2>Console</h2><span className={isError ? "has-error" : ""}>{isLoading ? "RUNNING" : isError ? "ERROR" : "OUTPUT"}</span></div>
              <pre>{isLoading ? "Running your solution…" : isError ? `Error: ${typeof errorMessage === "string" ? errorMessage : JSON.stringify(errorMessage)}` : output || "Your program output will appear here."}</pre>
            </section>
          </div>
        </section>
      </div>
    </main>
  );
}

export default CodeEditor;
