import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import kbService from '../../knowledge-base/services/kbService';
import { rankKbArticlesForTicket } from '../utils/aiAdapters';
import styles from './AiKbRecommendations.module.css';

export default function AiKbRecommendations({ ticket }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['kb', 'suggested-articles', 'published'],
    queryFn: ({ signal }) =>
      kbService.listArticles({ status: 'PUBLISHED', pageSize: 50 }, { signal }),
    enabled: Boolean(ticket?.id),
    staleTime: 5 * 60 * 1000,
  });

  const articles = useMemo(() => {
    const items = data?.items ?? data?.articles ?? (Array.isArray(data) ? data : []);
    return rankKbArticlesForTicket(items, ticket, 3);
  }, [data, ticket]);

  return (
    <div className={styles.container} aria-label="Suggested KB articles">
      <h4 className={styles.heading}>Suggested articles</h4>

      {isLoading ? (
        <p className={styles.statusText}>Finding relevant articles...</p>
      ) : isError ? (
        <p className={styles.statusText}>Unable to load suggested articles.</p>
      ) : articles.length === 0 ? (
        <p className={styles.statusText}>No matching articles found.</p>
      ) : (
        <div className={styles.linksList}>
          {articles.map((item) => (
            <Link
              key={item.id || item.article_id}
              to={`/knowledge-base/articles/${item.article_id || item.id}`}
              className={styles.articleLink}
            >
              <span className={styles.arrowIcon}>↗</span>
              <span className={styles.linkText}>{item.title}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
