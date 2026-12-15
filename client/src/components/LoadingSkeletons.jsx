import React from "react";

function Lines({ count = 3, className = "" }) {
  return <div className={`ec-skeleton-lines ${className}`}>{Array.from({ length: count }, (_, i) => <span key={i} />)}</div>;
}

export function DashboardSkeleton() {
  return <section className="ec-loading-page ec-dashboard-skeleton" role="status" aria-busy="true" aria-label="Loading your dashboard">
    <div className="ec-skeleton-block ec-skeleton-eyebrow" />
    <div className="ec-skeleton-block ec-skeleton-heading" />
    <div className="ec-skeleton-block ec-skeleton-copy" />
    <div className="ec-skeleton-grid ec-skeleton-grid-four">{[1,2,3,4].map(x=><div className="ec-skeleton-card" key={x}><span/><b/><i/></div>)}</div>
    <div className="ec-skeleton-grid ec-skeleton-grid-two"><div className="ec-skeleton-panel"><span/><b/><Lines count={4}/></div><div className="ec-skeleton-panel"><span/><b/><Lines count={4}/></div></div>
    <span className="ec-skeleton-sr">Loading your progress…</span>
  </section>;
}

export function ProblemPageSkeleton() {
  return <section className="ec-loading-page ec-problem-skeleton" role="status" aria-busy="true" aria-label="Loading problem">
    <div className="ec-skeleton-block ec-skeleton-eyebrow"/>
    <div className="ec-skeleton-block ec-skeleton-heading"/>
    <div className="ec-skeleton-block ec-skeleton-copy"/>
    <div className="ec-skeleton-grid ec-skeleton-grid-problem"><div className="ec-skeleton-panel"><span/><b/><Lines count={7}/><div className="ec-skeleton-code"><Lines count={8}/></div></div><div className="ec-skeleton-panel"><span/><b/><Lines count={5}/><div className="ec-skeleton-code"><Lines count={5}/></div></div></div>
    <span className="ec-skeleton-sr">Loading problem…</span>
  </section>;
}

export function ArticlePageSkeleton() {
  return <section className="ec-loading-page ec-article-skeleton" role="status" aria-busy="true" aria-label="Loading guide">
    <div className="ec-skeleton-block ec-skeleton-eyebrow"/>
    <div className="ec-skeleton-block ec-skeleton-heading"/>
    <div className="ec-skeleton-block ec-skeleton-copy"/>
    <div className="ec-skeleton-grid ec-skeleton-grid-article"><div className="ec-skeleton-panel"><Lines count={2}/><div className="ec-skeleton-block ec-skeleton-subheading"/><Lines count={5}/><div className="ec-skeleton-block ec-skeleton-subheading"/><Lines count={4}/><div className="ec-skeleton-code"><Lines count={6}/></div><Lines count={4}/></div><div className="ec-skeleton-panel ec-skeleton-toc"><span/><Lines count={6}/></div></div>
    <span className="ec-skeleton-sr">Loading guide…</span>
  </section>;
}

export function AdminLibrarySkeleton() {
  return <div className="ec-admin-skeleton" role="status" aria-busy="true" aria-label="Loading content library">
    <div className="ec-skeleton-grid ec-skeleton-grid-three">{[1,2,3].map(x=><div className="ec-skeleton-card" key={x}><span/><b/><i/></div>)}</div>
    <div className="ec-skeleton-panel"><span/><b/><div className="ec-admin-skeleton-tree">{[1,2,3,4,5,6].map(x=><div key={x}><i/><span/><em/></div>)}</div></div>
    <span className="ec-skeleton-sr">Loading content library…</span>
  </div>;
}

export function ContentFormSkeleton() {
  return <section className="ec-loading-page ec-form-skeleton" role="status" aria-busy="true" aria-label="Loading content editor">
    <div className="ec-skeleton-block ec-skeleton-eyebrow"/><div className="ec-skeleton-block ec-skeleton-heading"/><div className="ec-skeleton-block ec-skeleton-copy"/>
    {[1,2,3].map(x=><div className="ec-skeleton-panel" key={x}><span/><b/><div className="ec-skeleton-grid ec-skeleton-grid-two"><Lines count={3}/><Lines count={3}/></div><Lines count={2}/></div>)}
    <span className="ec-skeleton-sr">Loading content editor…</span>
  </section>;
}

export function StatsSkeleton() {
  return <section className="ec-loading-page ec-stats-skeleton" role="status" aria-busy="true" aria-label="Loading statistics">
    <div className="ec-skeleton-grid ec-skeleton-grid-four">{[1,2,3,4].map(x=><div className="ec-skeleton-card" key={x}><span/><b/><i/></div>)}</div>
    {[1,2].map(x=><div className="ec-skeleton-panel" key={x}><span/><b/><div className="ec-skeleton-chart"><i/><i/><i/><i/><i/><i/><i/><i/></div></div>)}
    <span className="ec-skeleton-sr">Loading statistics…</span>
  </section>;
}

export function CommandPaletteSkeleton() {
  return <div className="ec-command-skeleton" role="status" aria-busy="true" aria-label="Loading search results">
    {[1,2,3,4].map(x=><div key={x}><i/><span/><em/></div>)}
    <span className="ec-skeleton-sr">Loading search results…</span>
  </div>;
}
