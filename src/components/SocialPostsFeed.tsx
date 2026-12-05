'use client';

import { useMemo, useState } from 'react';
import { ArrowUpRight, Camera, Film, Globe, PlayCircle, Trash2 } from 'lucide-react';
import type { SocialPostItem } from '@/types/domain';

type PlatformFilter = 'all' | SocialPostItem['platform'];

const PLATFORM_META: Record<
  SocialPostItem['platform'],
  { label: string; fallbackCover: string }
> = {
  instagram: {
    label: 'Instagram',
    fallbackCover: '/assets/img/photo-f152759009-960.webp',
  },
  tiktok: {
    label: 'TikTok',
    fallbackCover: '/assets/img/photo-f145783454-960.webp',
  },
  youtube: {
    label: 'YouTube',
    fallbackCover: '/assets/img/photo-f102145781-960.webp',
  },
  facebook: {
    label: 'Facebook',
    fallbackCover: '/assets/img/photo-f125486006-960.webp',
  },
};

function PlatformIcon({ platform }: { platform: SocialPostItem['platform'] }) {
  if (platform === 'instagram') return <Camera size={14} aria-hidden="true" />;
  if (platform === 'tiktok') return <Film size={14} aria-hidden="true" />;
  if (platform === 'youtube') return <PlayCircle size={14} aria-hidden="true" />;
  return <Globe size={14} aria-hidden="true" />;
}

interface SocialPostsFeedProps {
  posts: ReadonlyArray<SocialPostItem>;
  embedded?: boolean;
  onDelete?: (postId: string) => void;
}

export function SocialPostsFeed({ posts, embedded = false, onDelete }: SocialPostsFeedProps) {
  const [filter, setFilter] = useState<PlatformFilter>('all');

  const availablePlatforms = useMemo(() => {
    const unique = new Set(posts.map((p) => p.platform));
    return Array.from(unique);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    if (filter === 'all') return posts;
    return posts.filter((p) => p.platform === filter);
  }, [posts, filter]);

  const content = (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {!embedded ? (
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
            Останні пости в соцмережах
          </h2>
        ) : (
          <span className="text-xs font-medium" style={{ color: 'var(--p-muted)' }}>
            Опубліковано на сайті ({filteredPosts.length})
          </span>
        )}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Фільтр платформ">
          <button
            type="button"
            aria-pressed={filter === 'all'}
            onClick={() => setFilter('all')}
            className={`ws-chip ${filter === 'all' ? 'ws-chip--active' : ''}`}
            style={{ minHeight: 40, padding: '4px 12px', fontSize: 13 }}
          >
            Усі
          </button>
          {availablePlatforms.map((platform) => (
            <button
              key={platform}
              type="button"
              aria-pressed={filter === platform}
              onClick={() => setFilter(platform)}
              className={`ws-chip ${filter === platform ? 'ws-chip--active' : ''}`}
              style={{ minHeight: 40, padding: '4px 12px', fontSize: 13 }}
            >
              {PLATFORM_META[platform].label}
            </button>
          ))}
        </div>
      </div>

      {filteredPosts.length === 0 ? (
        <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
          Для цієї платформи поки немає публікацій.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filteredPosts.map((post) => {
            const meta = PLATFORM_META[post.platform];
            const cover = post.coverUrl || meta.fallbackCover;
            return (
              <div
                key={post.id}
                className="group ws-card flex flex-col justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5"
                style={{ padding: 0, overflow: 'hidden', color: 'var(--p-ink)' }}
              >
                <a
                  href={post.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block no-underline"
                  style={{ color: 'inherit' }}
                >
                  <div style={{ aspectRatio: '16 / 10', overflow: 'hidden', background: 'var(--p-surface)' }}>
                    <img
                      src={cover}
                      alt={post.title}
                      width={960}
                      height={600}
                      loading="lazy"
                      decoding="async"
                      className="block w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div style={{ padding: '12px 14px 4px' }}>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className="inline-flex items-center gap-1.5 text-xs font-medium"
                        style={{ color: 'var(--p-action)' }}
                      >
                        <PlatformIcon platform={post.platform} />
                        <span>{meta.label}</span>
                      </span>
                      <span className="text-xs" style={{ color: 'var(--p-muted)' }}>
                        {post.publishedAt}
                      </span>
                    </div>
                    <p
                      className="m-0 text-sm font-medium"
                      style={{ lineHeight: 1.45, color: 'var(--p-ink)' }}
                    >
                      {post.title}
                    </p>
                  </div>
                </a>
                <div
                  className="flex items-center justify-between gap-2 text-xs font-medium"
                  style={{
                    padding: '8px 14px 12px',
                    color: 'var(--p-muted)',
                  }}
                >
                  <a
                    href={post.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 no-underline"
                    style={{ color: 'var(--p-muted)' }}
                  >
                    <span>Дивитися публікацію</span>
                    <ArrowUpRight size={14} style={{ color: 'var(--p-action)' }} aria-hidden="true" />
                  </a>
                  {onDelete ? (
                    <button
                      type="button"
                      onClick={() => onDelete(post.id)}
                      aria-label={`Видалити пост ${post.title}`}
                      className="inline-flex items-center gap-1 bg-transparent border-0 cursor-pointer text-xs"
                      style={{ color: '#8f261e', fontFamily: 'var(--font-text)', minHeight: 40, padding: '4px 8px' }}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>Видалити</span>
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!embedded ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 pt-3 text-xs"
          style={{ borderTop: '1px solid rgba(34, 38, 31, 0.14)', color: 'var(--p-muted)' }}
        >
          <span>Стежте за роботами майстрів щодня:</span>
          <div className="flex flex-wrap gap-4">
            <a href="https://instagram.com" target="_blank" rel="noreferrer" className="link">
              Instagram
            </a>
            <a href="https://tiktok.com" target="_blank" rel="noreferrer" className="link">
              TikTok
            </a>
            <a href="https://youtube.com" target="_blank" rel="noreferrer" className="link">
              YouTube
            </a>
          </div>
        </div>
      ) : null}
    </>
  );

  if (embedded) {
    return <div className="flex flex-col gap-3">{content}</div>;
  }

  return <div className="ws-panel flex flex-col gap-4">{content}</div>;
}
