import { Sparkles } from 'lucide-react';
import { activityColor } from '../lib/activity-color';
import { ACTIVITY_ICONS } from '../lib/activity-icons';

export function ActivityIcon({
  icon,
  color,
  className = 'size-4',
}: {
  icon: string | null;
  color?: string | null;
  className?: string;
}) {
  const Icon = (icon && ACTIVITY_ICONS[icon]) || Sparkles;
  return (
    <Icon
      aria-hidden="true"
      className={className}
      strokeWidth={1.75}
      style={color ? { color: activityColor(color) } : undefined}
    />
  );
}
