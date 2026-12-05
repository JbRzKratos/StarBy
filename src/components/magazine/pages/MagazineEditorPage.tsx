'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { MagazineEditor } from '@/components/magazine/editor';
import { getAuthToken, getRuntimeApiBase } from '@/lib/api';
import type { MagazineDocument } from '@/types/magazine';

function EditorContent() {
  const searchParams = useSearchParams();
  const templateId = searchParams.get('template') || 'tpl-vogue-editorial';
  const queryProjectId = searchParams.get('projectId') || '';

  const [pathProjectId] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const m = window.location.pathname.match(/\/magazine\/editor\/([^/?#]+)/);
    return m?.[1] && m[1] !== 'index.html' ? decodeURIComponent(m[1]) : '';
  });

  const projectId = queryProjectId || pathProjectId;
  const [loadedDoc, setLoadedDoc] = useState<MagazineDocument | undefined>(undefined);
  const [ready, setReady] = useState(!projectId);

  useEffect(() => {
    if (!projectId) {
      setReady(true);
      return;
    }
    let cancelled = false;

    const loadProject = async () => {
      try {
        const localRaw = localStorage.getItem(`fregoro_mag_${projectId}`);
        if (localRaw) {
          const parsed = JSON.parse(localRaw) as MagazineDocument;
          if (!cancelled) {
            setLoadedDoc(parsed);
            setReady(true);
          }
          return;
        }
      } catch {
        // ignore localStorage parse error
      }

      try {
        const token = getAuthToken();
        const res = await fetch(
          `${getRuntimeApiBase()}/api/magazine/projects/${encodeURIComponent(projectId)}`,
          {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          },
        );
        if (res.ok) {
          const data = (await res.json()) as { project?: MagazineDocument; document?: MagazineDocument };
          const doc = data.project || data.document;
          if (doc && !cancelled) {
            setLoadedDoc(doc);
          }
        }
      } catch {
        // Fall back to default template initialization
      } finally {
        if (!cancelled) setReady(true);
      }
    };

    void loadProject();
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  if (!ready) {
    return (
      <div className="h-screen w-screen bg-[#0A0A0C] flex items-center justify-center text-[#F5F1EA] font-mono text-xs">
        Loading FREGORO Magazine Project...
      </div>
    );
  }

  return <MagazineEditor initialDocument={loadedDoc} templateId={templateId} />;
}

export default function MagazineEditorPage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen w-screen bg-[#0A0A0C] flex items-center justify-center text-[#F5F1EA] font-mono text-xs">
          Loading FREGORO Magazine Studio...
        </div>
      }
    >
      <EditorContent />
    </Suspense>
  );
}
