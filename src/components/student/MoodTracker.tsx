import { MonitoringEntry } from '@/types';
import { cn } from '@/lib/utils';

interface MoodTrackerProps {
  entries: MonitoringEntry[];
}

const moodConfig = {
  excellent: { emoji: '😄', label: 'Excellent', color: 'bg-success' },
  good: { emoji: '🙂', label: 'Good', color: 'bg-primary' },
  neutral: { emoji: '😐', label: 'Neutral', color: 'bg-warning' },
  struggling: { emoji: '😟', label: 'Struggling', color: 'bg-orange-500' },
  critical: { emoji: '😰', label: 'Critical', color: 'bg-destructive' },
};

export function MoodTracker({ entries }: MoodTrackerProps) {
  // Mood resets daily — only show today's mood entries
  const todayStr = new Date().toDateString();
  const moodEntries = entries
    .filter((e) => e.mood && new Date(e.timestamp).toDateString() === todayStr);
  
  const moodCounts = moodEntries.reduce((acc, entry) => {
    if (entry.mood) {
      acc[entry.mood] = (acc[entry.mood] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  const latestMood = moodEntries[moodEntries.length - 1]?.mood || 'neutral';
  const config = moodConfig[latestMood];

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Current Mood</p>
          <p className="mt-1 font-semibold text-foreground">{config.label}</p>
        </div>
        <div className="text-4xl">{config.emoji}</div>
      </div>

      <div className="mt-6">
        <p className="mb-3 text-xs font-medium text-muted-foreground">Today's Mood Updates</p>
        <div className="flex gap-2">
          {moodEntries.length > 0 ? (
            moodEntries.map((entry, i) => (
              <div
                key={entry.id || i}
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-lg text-lg transition-transform hover:scale-110',
                  entry.mood && moodConfig[entry.mood].color + '/20'
                )}
                title={entry.mood ? moodConfig[entry.mood].label : 'Unknown'}
              >
                {entry.mood ? moodConfig[entry.mood].emoji : '❓'}
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No mood logged today yet</p>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-5 gap-2">
        {Object.entries(moodConfig).map(([key, value]) => (
          <div key={key} className="text-center">
            <div className={cn(
              'mx-auto mb-1 flex h-8 w-8 items-center justify-center rounded-full text-sm',
              value.color + '/20'
            )}>
              {value.emoji}
            </div>
            <p className="text-xs text-muted-foreground">{moodCounts[key] || 0}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
