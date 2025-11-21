interface ProgressBarProps {
  stage: string;
  percent: number;
}

export function ProgressBar({ stage, percent }: ProgressBarProps) {
  return (
    <section className="progress-section">
      <h2>Processing</h2>
      <div className="progress-bar-container">
        <div
          className="progress-bar"
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
      <p className="progress-status">
        {stage} ({Math.round(percent)}%)
      </p>
    </section>
  );
}
