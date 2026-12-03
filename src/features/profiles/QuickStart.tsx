import { Link } from 'react-router';
import { Card, CheckIcon } from '@/shared/ui';
import styles from './QuickStart.module.css';
import type { SetupStep } from './setup';

/** Guided first launch: 3 steps to a configured day. */
export function QuickStart({ steps }: { steps: readonly SetupStep[] }) {
  const next = steps.findIndex((step) => !step.done);

  return (
    <Card as="section" aria-labelledby="quick-start" className={styles.card}>
      <h2 id="quick-start" className={styles.title}>
        Bienvenue dans Cairn
      </h2>
      <p className={styles.muted}>Trois étapes pour composer ta première journée.</p>
      <ol className={styles.steps} role="list">
        {steps.map((step, index) => (
          <li key={step.title} className={styles.step} data-done={step.done || undefined}>
            <span className={styles.marker} aria-hidden="true">
              {step.done ? <CheckIcon /> : index + 1}
            </span>
            <span className={styles.stepText}>
              <span className={styles.stepTitle}>
                {step.title}
                <span className={styles.status}>{step.done ? ' · Fait' : ' · À faire'}</span>
              </span>
              <span className={styles.muted}>{step.description}</span>
              {index === next && (
                <Link to={step.to} className={styles.link}>
                  {step.linkLabel}
                </Link>
              )}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
