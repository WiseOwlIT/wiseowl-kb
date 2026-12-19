import React from 'react';
import clsx from 'clsx';
import styles from './styles.module.css';

const STATUS_LABELS = {
  confirmed: 'Confirmed by organisation',
  claimed: 'Claimed, not confirmed',
  advisory: 'Advisory',
  disruption: 'Service disruption',
  government: 'Government response',
};

export function Timeline({children}) {
  return <ol className={styles.timeline}>{children}</ol>;
}

/**
 * One dated entry on the timeline.
 * date: display date, for example "10 Dec 2026"
 * title: organisation or event name
 * status: one of the STATUS_LABELS keys
 * sources: [{label, href}] links that back the entry
 */
export function TimelineEntry({date, title, status = 'confirmed', sources = [], children}) {
  return (
    <li className={styles.entry}>
      <span className={clsx(styles.dot, styles[status])} aria-hidden="true" />
      <div className={styles.card}>
        <div className={styles.meta}>
          <time className={styles.date}>{date}</time>
          <span className={clsx(styles.badge, styles[status])}>{STATUS_LABELS[status] ?? status}</span>
        </div>
        <h3 className={styles.title}>{title}</h3>
        <div className={styles.body}>{children}</div>
        {sources.length > 0 && (
          <p className={styles.sources}>
            <strong>Source{sources.length > 1 ? 's' : ''}:</strong>{' '}
            {sources.map((source, index) => (
              <React.Fragment key={source.href}>
                {index > 0 && ' · '}
                <a href={source.href} target="_blank" rel="noopener noreferrer">
                  {source.label}
                </a>
              </React.Fragment>
            ))}
          </p>
        )}
      </div>
    </li>
  );
}

export default Timeline;
